import { describe, expect, it } from 'vitest'
import { sortByRecent, todayString, type Transaction } from '@/domain/transaction'
import { summarize } from '@/domain/transactionSummary'
import { toNewTransactionDocument, toTransaction } from '@/infrastructure/firestore/transactionMapper'

function tx(partial: Partial<Transaction>): Transaction {
  return {
    id: 'x',
    categoryId: 'c',
    type: 'expense',
    amount: 0,
    date: '2026-12-01',
    memo: 'm',
    status: 'pending',
    createdAt: 0,
    ...partial,
  }
}

describe('summarize', () => {
  it('취소된 거래를 빼고 수입·지출·잔액을 계산한다', () => {
    const totals = summarize([
      tx({ type: 'income', amount: 500_000, status: 'settled' }),
      tx({ type: 'expense', amount: 120_000, status: 'pending' }),
      tx({ type: 'expense', amount: 30_000, status: 'settled' }),
      tx({ type: 'expense', amount: 999_999, status: 'canceled' }),
    ])
    expect(totals).toEqual({ income: 500_000, expense: 150_000, balance: 350_000 })
  })

  it('지출이 더 많으면 잔액이 음수가 된다', () => {
    expect(summarize([tx({ amount: 1000 })]).balance).toBe(-1000)
  })
})

describe('sortByRecent', () => {
  it('거래일 내림차순, 같은 날이면 나중에 만든 거래가 먼저 온다', () => {
    const sorted = sortByRecent([
      tx({ id: 'a', date: '2026-11-30', createdAt: 5 }),
      tx({ id: 'b', date: '2026-12-01', createdAt: 1 }),
      tx({ id: 'c', date: '2026-12-01', createdAt: 2 }),
    ])
    expect(sorted.map((t) => t.id)).toEqual(['c', 'b', 'a'])
  })
})

describe('todayString', () => {
  it('로컬 날짜를 YYYY-MM-DD 로 만든다', () => {
    expect(todayString(new Date(2026, 0, 9))).toBe('2026-01-09')
  })
})

describe('transactionMapper', () => {
  it('Timestamp 를 ms 로 바꾸고 정상 문서를 그대로 옮긴다', () => {
    const t = toTransaction('t1', {
      categoryId: 'c1',
      type: 'income',
      amount: 1000,
      date: '2026-12-01',
      memo: '회비',
      status: 'settled',
      createdAt: { toMillis: () => 123 },
    })
    expect(t).toEqual({
      id: 't1',
      categoryId: 'c1',
      type: 'income',
      amount: 1000,
      date: '2026-12-01',
      memo: '회비',
      status: 'settled',
      createdAt: 123,
    })
  })

  it('알 수 없는 상태는 가장 제한이 강한 취소됨으로, 저장 전 시각은 현재 시각으로 처리한다', () => {
    const t = toTransaction('t2', { status: 'weird', createdAt: null }, 999)
    expect(t.status).toBe('canceled')
    expect(t.createdAt).toBe(999)
    expect(t.amount).toBe(0)
  })

  it('새 문서는 정산 대기 상태로 시작한다', () => {
    const data = toNewTransactionDocument({ categoryId: 'c', type: 'expense', amount: 1, date: '2026-12-01', memo: 'm' })
    expect(data.status).toBe('pending')
    expect(data.createdAt).toBeDefined()
  })
})
