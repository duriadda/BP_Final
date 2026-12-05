/**
 * 예산 항목(카테고리) 도메인 모델과 순수 계산 함수.
 * Vue·Firebase에 의존하지 않으므로 단위 테스트로 바로 검증할 수 있다.
 */

export type CategoryType = 'income' | 'expense'

export interface Category {
  id: string
  name: string
  type: CategoryType
  budget: number
  archived: boolean
}

/** 검증을 통과해 저장할 수 있는 형태로 정리된 입력값 */
export interface CategoryDraft {
  name: string
  type: CategoryType
  budget: number
}

export const MAX_NAME_LENGTH = 20
export const MAX_BUDGET = 1_000_000_000

export const CATEGORY_TYPE_LABEL: Record<CategoryType, string> = {
  income: '수입',
  expense: '지출',
}

/** 목록이 비어 있을 때 한 번에 만들 수 있는 학생회 기본 항목 */
export const DEFAULT_CATEGORIES: readonly CategoryDraft[] = [
  { name: '학생회비', type: 'income', budget: 0 },
  { name: '학교 지원금', type: 'income', budget: 0 },
  { name: '후원·협찬', type: 'income', budget: 0 },
  { name: '행사비', type: 'expense', budget: 0 },
  { name: '간식·다과비', type: 'expense', budget: 0 },
  { name: '홍보·인쇄비', type: 'expense', budget: 0 },
  { name: '운영·사무비', type: 'expense', budget: 0 },
  { name: '복지비', type: 'expense', budget: 0 },
]

/** 보관되지 않은 항목 중 해당 구분만 고른다. */
export function activeByType(categories: readonly Category[], type: CategoryType): Category[] {
  return categories.filter((c) => !c.archived && c.type === type)
}

export function archivedOnly(categories: readonly Category[]): Category[] {
  return categories.filter((c) => c.archived)
}

export function totalBudget(categories: readonly Category[]): number {
  return categories.reduce((sum, c) => sum + c.budget, 0)
}
