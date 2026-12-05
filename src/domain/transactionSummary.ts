import type { PeriodStrategy } from './periodStrategy'
import type { Transaction } from './transaction'
import { stateOf } from './transactionState'

export interface TransactionTotals {
  income: number
  expense: number
  /** 수입 − 지출 */
  balance: number
}

/** 합계에 포함되는 상태(취소 제외)의 거래만 남긴다. 어떤 상태가 포함되는지는 상태 객체가 정한다. */
export function countedOnly(transactions: readonly Transaction[]): Transaction[] {
  return transactions.filter((t) => stateOf(t.status).countsInTotals)
}

export function summarize(transactions: readonly Transaction[]): TransactionTotals {
  let income = 0
  let expense = 0
  for (const t of countedOnly(transactions)) {
    if (t.type === 'income') income += t.amount
    else expense += t.amount
  }
  return { income, expense, balance: income - expense }
}

export interface PeriodRow extends TransactionTotals {
  key: string
  label: string
  /** 합계에 포함된 거래 수 */
  count: number
}

/**
 * 전달받은 기준(strategy)으로 기간을 나눠 기간별 합계를 만든다. 최근 기간이 먼저 온다.
 * 기준이 바뀌어도 이 함수는 그대로다. (periodStrategy.ts 참고)
 */
export function groupByPeriod(transactions: readonly Transaction[], strategy: PeriodStrategy): PeriodRow[] {
  const groups = new Map<string, Transaction[]>()
  for (const t of countedOnly(transactions)) {
    const key = strategy.keyOf(t.date)
    const group = groups.get(key)
    if (group) group.push(t)
    else groups.set(key, [t])
  }

  return [...groups.entries()]
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([key, group]) => ({ key, label: strategy.labelOf(key), count: group.length, ...summarize(group) }))
}
