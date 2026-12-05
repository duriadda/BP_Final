import type { Transaction } from './transaction'
import { stateOf } from './transactionState'

export interface TransactionTotals {
  income: number
  expense: number
  /** 수입 − 지출 */
  balance: number
}

/** 합계에 포함되는 상태(취소 제외)의 거래만 더한다. 어떤 상태가 포함되는지는 상태 객체가 정한다. */
export function summarize(transactions: readonly Transaction[]): TransactionTotals {
  let income = 0
  let expense = 0
  for (const t of transactions) {
    if (!stateOf(t.status).countsInTotals) continue
    if (t.type === 'income') income += t.amount
    else expense += t.amount
  }
  return { income, expense, balance: income - expense }
}
