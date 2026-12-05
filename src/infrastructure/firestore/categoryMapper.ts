import { serverTimestamp, type DocumentData, type FieldValue } from 'firebase/firestore'
import type { Category, CategoryDraft } from '@/domain/category'

/**
 * Firestore 문서 형식 ↔ 도메인 모델(Category) 변환.
 *
 * Firestore에서 읽은 값은 타입이 보장되지 않으므로(unknown) 여기서 한 번만 정리해,
 * 나머지 코드는 항상 올바른 Category 타입만 다루게 한다.
 */

export interface CategoryDocument {
  name: string
  type: 'income' | 'expense'
  budget: number
  archived: boolean
  createdAt: FieldValue
  updatedAt: FieldValue
}

/** 문서 데이터를 Category로 바꾼다. 잘못된 값은 안전한 기본값으로 대체한다. */
export function toCategory(id: string, data: DocumentData): Category {
  const budget = Number(data.budget)
  return {
    id,
    name: typeof data.name === 'string' ? data.name : '',
    type: data.type === 'income' ? 'income' : 'expense',
    budget: Number.isFinite(budget) ? budget : 0,
    archived: data.archived === true,
  }
}

/** 새 항목을 저장할 문서 데이터. 생성·수정 시각은 서버 시각을 쓴다(Security Rules에서 검사). */
export function toNewDocument(draft: CategoryDraft): CategoryDocument {
  return {
    name: draft.name,
    type: draft.type,
    budget: draft.budget,
    archived: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }
}
