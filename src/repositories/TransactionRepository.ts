import type { Transaction, TransactionDraft, TransactionStatus } from '@/domain/transaction'
import type { Unsubscribe } from './CategoryRepository'

/**
 * 거래 내역 저장소 인터페이스. (CategoryRepository와 같은 이유로 분리한다.)
 * 거래는 삭제하지 않으므로 delete 메서드가 없다. 잘못된 거래는 취소 상태로 바꾼다.
 */
export interface TransactionRepository {
  /** 목록이 바뀔 때마다 전체 목록을 전달한다. 정렬은 호출하는 쪽에서 한다. */
  subscribe(onChange: (transactions: Transaction[]) => void, onError: (error: unknown) => void): Unsubscribe

  /** 새 거래는 항상 정산 대기 상태로 만든다. */
  create(draft: TransactionDraft): Promise<void>

  /** 구분(type)은 바꿀 수 없으므로 나머지 내용만 받는다. */
  update(id: string, changes: Omit<TransactionDraft, 'type'>): Promise<void>

  updateStatus(id: string, status: TransactionStatus): Promise<void>
}
