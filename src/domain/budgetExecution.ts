import type { Category } from './category'
import type { Transaction } from './transaction'
import { countedOnly } from './transactionSummary'

/**
 * 지출 항목별 예산 집행 현황.
 * 집행액 = 해당 항목의 지출 거래 중 합계에 포함되는 것(취소 제외)의 금액 합.
 */

/** 집행률이 이 값 이상이면 '주의'로 표시한다. */
export const WARNING_RATE = 0.8

/**
 * - none: 예산도 집행도 없음
 * - ok: 예산 범위 안 (80% 미만)
 * - warning: 80% 이상 ~ 100% 이하
 * - over: 예산 초과, 또는 예산 0원인데 지출이 있음
 */
export type ExecutionLevel = 'none' | 'ok' | 'warning' | 'over'

export interface ExecutionRow {
  category: Category
  budget: number
  spent: number
  /** 남은 예산. 초과하면 음수 */
  remaining: number
  /** 집행률(0~). 예산이 0원이면 계산할 수 없으므로 null */
  rate: number | null
  level: ExecutionLevel
}

export interface ExecutionReport {
  rows: ExecutionRow[]
  totalBudget: number
  totalSpent: number
}

export function executionLevel(budget: number, spent: number): ExecutionLevel {
  if (budget === 0) return spent > 0 ? 'over' : 'none'
  if (spent > budget) return 'over'
  return spent / budget >= WARNING_RATE ? 'warning' : 'ok'
}

/**
 * 지출 항목별 집행 현황을 만든다. 항목 순서는 넘겨받은 목록 순서를 따른다.
 * 보관된 항목은 집행액이 있을 때만 포함한다(과거 지출 기록을 숨기지 않기 위해서).
 */
export function computeExecution(
  categories: readonly Category[],
  transactions: readonly Transaction[],
): ExecutionReport {
  const spentByCategory = new Map<string, number>()
  for (const t of countedOnly(transactions)) {
    if (t.type !== 'expense') continue
    spentByCategory.set(t.categoryId, (spentByCategory.get(t.categoryId) ?? 0) + t.amount)
  }

  const rows: ExecutionRow[] = []
  for (const category of categories) {
    if (category.type !== 'expense') continue
    const spent = spentByCategory.get(category.id) ?? 0
    if (category.archived && spent === 0) continue
    rows.push({
      category,
      budget: category.budget,
      spent,
      remaining: category.budget - spent,
      rate: category.budget > 0 ? spent / category.budget : null,
      level: executionLevel(category.budget, spent),
    })
  }

  return {
    rows,
    totalBudget: rows.reduce((sum, r) => sum + r.budget, 0),
    totalSpent: rows.reduce((sum, r) => sum + r.spent, 0),
  }
}
