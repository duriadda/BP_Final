import { describe, expect, it } from 'vitest'
import { computeExecution, executionLevel } from '@/domain/budgetExecution'
import type { Category } from '@/domain/category'
import type { Transaction } from '@/domain/transaction'

const categories: Category[] = [
  { id: 'event', name: '행사비', type: 'expense', budget: 100_000, archived: false },
  { id: 'snack', name: '간식비', type: 'expense', budget: 50_000, archived: false },
  { id: 'print', name: '인쇄비', type: 'expense', budget: 0, archived: false },
  { id: 'old', name: '예전 항목', type: 'expense', budget: 10_000, archived: true },
  { id: 'old-unused', name: '안 쓴 보관 항목', type: 'expense', budget: 10_000, archived: true },
  { id: 'dues', name: '학생회비', type: 'income', budget: 0, archived: false },
]

function tx(categoryId: string, amount: number, partial: Partial<Transaction> = {}): Transaction {
  return {
    id: `${categoryId}-${amount}`,
    categoryId,
    type: 'expense',
    amount,
    date: '2026-12-01',
    memo: 'm',
    status: 'pending',
    createdAt: 0,
    ...partial,
  }
}

describe('executionLevel', () => {
  it.each([
    [0, 0, 'none'],
    [0, 1, 'over'],
    [100, 0, 'ok'],
    [100, 79, 'ok'],
    [100, 80, 'warning'],
    [100, 100, 'warning'],
    [100, 101, 'over'],
  ] as const)('예산 %i, 집행 %i → %s', (budget, spent, level) => {
    expect(executionLevel(budget, spent)).toBe(level)
  })
})

describe('computeExecution', () => {
  const transactions = [
    tx('event', 60_000, { status: 'settled' }),
    tx('event', 25_000),
    tx('event', 500_000, { status: 'canceled' }), // 취소는 제외
    tx('snack', 70_000),
    tx('print', 5_000),
    tx('old', 3_000, { status: 'settled' }),
    tx('dues', 300_000, { type: 'income' }), // 수입은 집행액이 아니다
  ]
  const report = computeExecution(categories, transactions)

  it('지출 항목별 집행액·잔여·집행률·단계를 계산한다', () => {
    expect(report.rows.map((r) => [r.category.id, r.spent, r.remaining, r.rate, r.level])).toEqual([
      ['event', 85_000, 15_000, 0.85, 'warning'],
      ['snack', 70_000, -20_000, 1.4, 'over'],
      ['print', 5_000, -5_000, null, 'over'],
      ['old', 3_000, 7_000, 0.3, 'ok'],
    ])
  })

  it('집행액 없는 보관 항목과 수입 항목은 표에 넣지 않는다', () => {
    const ids = report.rows.map((r) => r.category.id)
    expect(ids).not.toContain('old-unused')
    expect(ids).not.toContain('dues')
  })

  it('표에 들어간 항목의 배정·집행 합계를 낸다', () => {
    expect(report.totalBudget).toBe(160_000)
    expect(report.totalSpent).toBe(163_000)
  })

  it('거래가 없으면 활성 지출 항목만 0원으로 보여준다', () => {
    const empty = computeExecution(categories, [])
    expect(empty.rows.map((r) => r.category.id)).toEqual(['event', 'snack', 'print'])
    expect(empty.totalSpent).toBe(0)
  })
})
