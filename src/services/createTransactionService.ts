import { getFirebase } from '@/infrastructure/firebase'
import { FirestoreTransactionRepository } from '@/infrastructure/firestore/FirestoreTransactionRepository'
import { TransactionService } from './TransactionService'

/** 로그인한 사용자의 거래 내역 서비스를 만든다. (createCategoryService와 같은 역할) */
export function createTransactionService(uid: string): TransactionService {
  return new TransactionService(new FirestoreTransactionRepository(getFirebase().db, uid))
}
