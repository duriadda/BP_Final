import { describe, expect, it } from 'vitest'
import type { Category } from '@/domain/category'
import { validateTransaction, type TransactionInput } from '@/domain/transactionValidator'

const categories: Category[] = [
  { id: 'event', name: '행사비', type: 'expense', budget: 100_000, archived: false },
  { id: 'snack', name: '간식비', type: 'expense', budget: 0, archived: true },
  { id: 'dues', name: '학생회비', type: 'income', budget: 0, archived: false },
]
const TODAY = '2026-12-05'
const base: TransactionInput = { categoryId: 'event', amount: '15000', date: '2026-12-01', memo: ' 현수막 인쇄 ' }

function check(input: Partial<TransactionInput>, original?: { categoryId: string; type: 'income' | 'expense' }) {
  return validateTransaction({ ...base, ...input }, categories, { today: TODAY, original })
}

describe('validateTransaction', () => {
  it('통과하면 구분을 항목에서 가져오고 금액·내용을 정리한다', () => {
    expect(check({})).toEqual({
      ok: true,
      value: { categoryId: 'event', type: 'expense', amount: 15_000, date: '2026-12-01', memo: '현수막 인쇄' },
    })
    expect(check({ categoryId: 'dues', amount: 300_000 })).toMatchObject({ ok: true, value: { type: 'income' } })
  })

  it('항목을 고르지 않았거나 없는 항목이면 거절한다', () => {
    expect(check({ categoryId: '' })).toEqual({ ok: false, error: '예산 항목을 선택해주세요.' })
    expect(check({ categoryId: 'nope' }).ok).toBe(false)
  })

  it('보관된 항목에는 새로 기록할 수 없지만, 원래 그 항목이던 거래는 수정할 수 있다', () => {
    expect(check({ categoryId: 'snack' })).toEqual({ ok: false, error: '보관된 예산 항목에는 거래를 기록할 수 없습니다.' })
    expect(check({ categoryId: 'snack' }, { categoryId: 'snack', type: 'expense' }).ok).toBe(true)
  })

  it('수정할 때 구분이 다른 항목으로 바꿀 수 없다', () => {
    expect(check({ categoryId: 'dues' }, { categoryId: 'event', type: 'expense' })).toEqual({
      ok: false,
      error: '수입·지출 구분이 다른 항목으로는 바꿀 수 없습니다.',
    })
  })

  it('금액은 1원 이상 10억 원 이하의 정수만 허용한다', () => {
    expect(check({ amount: '' })).toEqual({ ok: false, error: '금액을 입력해주세요.' })
    for (const amount of ['0', '-5', '1.5', 'abc', 0]) {
      expect(check({ amount })).toEqual({ ok: false, error: '금액은 1원 이상의 정수(원)로 입력해주세요.' })
    }
    expect(check({ amount: 1 }).ok).toBe(true)
    expect(check({ amount: 1_000_000_000 }).ok).toBe(true)
    expect(check({ amount: 1_000_000_001 }).ok).toBe(false)
  })

  it('없는 날짜와 형식이 틀린 날짜를 거절한다', () => {
    for (const date of ['', '2026-02-30', '2026-13-01', '2026/12/01', '20261201']) {
      expect(check({ date })).toEqual({ ok: false, error: '거래일을 올바르게 입력해주세요.' })
    }
  })

  it('오늘까지는 허용하고 미래 날짜는 거절한다', () => {
    expect(check({ date: TODAY }).ok).toBe(true)
    expect(check({ date: '2026-12-06' })).toEqual({ ok: false, error: '미래 날짜로는 기록할 수 없습니다.' })
  })

  it('내용은 1~50자여야 한다', () => {
    expect(check({ memo: '   ' })).toEqual({ ok: false, error: '거래 내용을 입력해주세요.' })
    expect(check({ memo: 'ㄱ'.repeat(50) }).ok).toBe(true)
    expect(check({ memo: 'ㄱ'.repeat(51) }).ok).toBe(false)
  })
})
