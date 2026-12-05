import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  type CollectionReference,
  type Firestore,
} from 'firebase/firestore'
import type { Transaction, TransactionDraft, TransactionStatus } from '@/domain/transaction'
import type { Unsubscribe } from '@/repositories/CategoryRepository'
import type { TransactionRepository } from '@/repositories/TransactionRepository'
import { toNewTransactionDocument, toTransaction } from './transactionMapper'

/**
 * TransactionRepository의 Firestore 구현.
 * 데이터 경로: users/{uid}/transactions/{transactionId}
 */
export class FirestoreTransactionRepository implements TransactionRepository {
  private readonly collectionRef: CollectionReference

  constructor(db: Firestore, uid: string) {
    this.collectionRef = collection(db, 'users', uid, 'transactions')
  }

  // 거래일 + 생성 시각으로 정렬하려면 복합 색인이 필요하므로, 전체를 받아 화면 쪽에서 정렬한다.
  subscribe(onChange: (transactions: Transaction[]) => void, onError: (error: unknown) => void): Unsubscribe {
    return onSnapshot(
      this.collectionRef,
      (snapshot) => onChange(snapshot.docs.map((d) => toTransaction(d.id, d.data({ serverTimestamps: 'estimate' })))),
      onError,
    )
  }

  async create(draft: TransactionDraft): Promise<void> {
    await addDoc(this.collectionRef, toNewTransactionDocument(draft))
  }

  async update(id: string, changes: Omit<TransactionDraft, 'type'>): Promise<void> {
    await updateDoc(doc(this.collectionRef, id), { ...changes, updatedAt: serverTimestamp() })
  }

  async updateStatus(id: string, status: TransactionStatus): Promise<void> {
    await updateDoc(doc(this.collectionRef, id), { status, updatedAt: serverTimestamp() })
  }
}
