import { getFirebase } from '@/infrastructure/firebase'
import { FirestoreCategoryRepository } from '@/infrastructure/firestore/FirestoreCategoryRepository'
import { CategoryService } from './CategoryService'

/**
 * 로그인한 사용자의 예산 항목 서비스를 만든다.
 * 화면이 Firestore 구현 클래스를 알 필요가 없도록, 구현체 선택은 이곳에서만 한다.
 */
export function createCategoryService(uid: string): CategoryService {
  return new CategoryService(new FirestoreCategoryRepository(getFirebase().db, uid))
}
