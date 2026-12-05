import { serverTimestamp, type DocumentData, type FieldValue } from 'firebase/firestore'
import type { Transaction, TransactionDraft, TransactionStatus } from '@/domain/transaction'

/** Firestore 문서 형식 ↔ 도메인 모델(Transaction) 변환. (categoryMapper와 같은 역할) */

export interface TransactionDocument extends TransactionDraft {
  status: TransactionStatus
  createdAt: FieldValue
  updatedAt: FieldValue
}

const STATUSES: readonly TransactionStatus[] = ['pending', 'settled', 'canceled']

/** Firestore Timestamp 이면 ms 로, 서버 저장 전(null)이거나 형식이 다르면 fallback 을 쓴다. */
function toMillis(value: unknown, fallback: number): number {
  if (typeof value === 'object' && value !== null && 'toMillis' in value) {
    const millis = (value as { toMillis: () => unknown }).toMillis()
    if (typeof millis === 'number') return millis
  }
  return fallback
}

/** 문서 데이터를 Transaction으로 바꾼다. 잘못된 값은 안전한 기본값으로 대체한다. */
export function toTransaction(id: string, data: DocumentData, now: number = Date.now()): Transaction {
  const amount = Number(data.amount)
  return {
    id,
    categoryId: typeof data.categoryId === 'string' ? data.categoryId : '',
    type: data.type === 'income' ? 'income' : 'expense',
    amount: Number.isFinite(amount) ? amount : 0,
    date: typeof data.date === 'string' ? data.date : '',
    memo: typeof data.memo === 'string' ? data.memo : '',
    // 알 수 없는 상태는 가장 제한이 강한 '취소됨'으로 취급해 잘못 수정되지 않게 한다
    status: STATUSES.includes(data.status) ? data.status : 'canceled',
    createdAt: toMillis(data.createdAt, now),
  }
}

/** 새 거래를 저장할 문서 데이터. 항상 정산 대기 상태로 시작한다(Security Rules에서 검사). */
export function toNewTransactionDocument(draft: TransactionDraft): TransactionDocument {
  return {
    categoryId: draft.categoryId,
    type: draft.type,
    amount: draft.amount,
    date: draft.date,
    memo: draft.memo,
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }
}
