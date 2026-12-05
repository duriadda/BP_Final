import { describe, expect, it } from 'vitest'
import { PERIOD_STRATEGIES, periodStrategyOf } from '@/domain/periodStrategy'
import type { Transaction } from '@/domain/transaction'
import { groupByPeriod } from '@/domain/transactionSummary'

const monthly = periodStrategyOf('month')
const semester = periodStrategyOf('semester')
const academicYear = periodStrategyOf('academicYear')

describe('월별 기준', () => {
  it('연·월로 묶고 이름을 붙인다', () => {
    expect(monthly.keyOf('2026-12-05')).toBe('2026-12')
    expect(monthly.labelOf('2026-03')).toBe('2026년 3월')
  })
})

describe('학기별 기준', () => {
  it.each([
    ['2026-03-01', '2026-1'],
    ['2026-08-31', '2026-1'],
    ['2026-09-01', '2026-2'],
    ['2026-12-31', '2026-2'],
    ['2027-01-15', '2026-2'], // 겨울방학은 전년도 2학기
    ['2027-02-28', '2026-2'],
    ['2026-02-28', '2025-2'],
  ])('%s → %s', (date, key) => {
    expect(semester.keyOf(date)).toBe(key)
  })

  it('학기 이름에 기간을 함께 표시한다', () => {
    expect(semester.labelOf('2026-1')).toBe('2026학년도 1학기 (3~8월)')
    expect(semester.labelOf('2026-2')).toBe('2026학년도 2학기 (9~2월)')
  })
})

describe('학년도별 기준', () => {
  it('3월에 새 학년도가 시작한다', () => {
    expect(academicYear.keyOf('2026-02-28')).toBe('2025')
    expect(academicYear.keyOf('2026-03-01')).toBe('2026')
    expect(academicYear.labelOf('2026')).toBe('2026학년도 (2026.3~2027.2)')
  })
})

describe('모든 기준 공통', () => {
  it('키의 사전순 정렬이 시간순과 같다', () => {
    const dates = ['2025-11-30', '2026-01-10', '2026-02-28', '2026-03-01', '2026-09-01', '2027-01-01']
    for (const s of PERIOD_STRATEGIES) {
      const keys = dates.map((d) => s.keyOf(d))
      expect([...keys].sort()).toEqual(keys)
    }
  })

  it('알 수 없는 기준 id 는 월별로 처리한다', () => {
    expect(periodStrategyOf('nope' as never).id).toBe('month')
  })
})

function tx(date: string, type: 'income' | 'expense', amount: number, status: Transaction['status'] = 'pending') {
  return { id: date + amount, categoryId: 'c', type, amount, date, memo: 'm', status, createdAt: 0 } as Transaction
}

describe('groupByPeriod', () => {
  const transactions = [
    tx('2026-03-10', 'income', 500_000, 'settled'),
    tx('2026-04-02', 'expense', 120_000),
    tx('2026-09-15', 'expense', 80_000, 'settled'),
    tx('2027-01-20', 'expense', 30_000),
    tx('2026-09-20', 'expense', 999_999, 'canceled'),
  ]

  it('같은 거래도 기준에 따라 다르게 묶인다', () => {
    expect(groupByPeriod(transactions, monthly).map((r) => r.key)).toEqual([
      '2027-01',
      '2026-09',
      '2026-04',
      '2026-03',
    ])
    expect(groupByPeriod(transactions, semester)).toEqual([
      { key: '2026-2', label: '2026학년도 2학기 (9~2월)', count: 2, income: 0, expense: 110_000, balance: -110_000 },
      { key: '2026-1', label: '2026학년도 1학기 (3~8월)', count: 2, income: 500_000, expense: 120_000, balance: 380_000 },
    ])
    expect(groupByPeriod(transactions, academicYear)).toHaveLength(1)
  })

  it('취소된 거래는 집계와 거래 수에서 빠진다', () => {
    const sep = groupByPeriod(transactions, monthly).find((r) => r.key === '2026-09')!
    expect(sep).toMatchObject({ count: 1, expense: 80_000 })
  })

  it('거래가 없으면 빈 배열', () => {
    expect(groupByPeriod([], monthly)).toEqual([])
  })
})
