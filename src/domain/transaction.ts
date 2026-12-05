import type { CategoryType } from './category'

/**
 * 거래 내역 도메인 모델.
 * 거래는 하나의 예산 항목에 속하고, 구분(수입/지출)은 항목의 구분을 따른다.
 */

export type TransactionStatus = 'pending' | 'settled' | 'canceled'

export interface Transaction {
  id: string
  categoryId: string
  type: CategoryType
  amount: number
  /** 거래일 'YYYY-MM-DD' (시간대 문제를 피하려고 날짜 문자열로 저장한다) */
  date: string
  memo: string
  status: TransactionStatus
  /** 생성 시각(ms). 같은 날짜 거래의 정렬에만 쓴다. 서버 저장 전이면 현재 시각. */
  createdAt: number
}

/** 검증을 통과해 저장할 수 있는 형태로 정리된 입력값 */
export interface TransactionDraft {
  categoryId: string
  type: CategoryType
  amount: number
  date: string
  memo: string
}

export const MAX_AMOUNT = 1_000_000_000
export const MAX_MEMO_LENGTH = 50

/** 로컬 시간 기준 오늘 날짜 'YYYY-MM-DD' */
export function todayString(now: Date = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** 최근 거래가 위로 오도록 거래일 → 생성 시각 순으로 내림차순 정렬한 새 배열을 돌려준다. */
export function sortByRecent(transactions: readonly Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) =>
    a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1,
  )
}
