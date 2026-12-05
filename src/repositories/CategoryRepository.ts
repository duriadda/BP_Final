import type { Category, CategoryDraft } from '@/domain/category'

export type Unsubscribe = () => void

/**
 * 예산 항목 저장소 인터페이스.
 *
 * 서비스와 화면은 이 인터페이스에만 의존하므로 저장 방식(Firestore 등)을 몰라도 된다.
 * 테스트에서는 메모리 구현으로 바꿔 끼워 Firebase 없이 서비스 규칙을 검증한다.
 * 한 사용자의 항목만 다루며, 어떤 사용자인지는 구현체를 만들 때 정한다.
 */
export interface CategoryRepository {
  /** 목록이 바뀔 때마다 생성 순서대로 정렬된 전체 목록을 전달한다. */
  subscribe(onChange: (categories: Category[]) => void, onError: (error: unknown) => void): Unsubscribe

  create(draft: CategoryDraft): Promise<void>

  /** 여러 항목을 한 번에 만든다. 일부만 저장되는 일은 없어야 한다. */
  createMany(drafts: readonly CategoryDraft[]): Promise<void>

  /** 구분(type)은 바꿀 수 없으므로 이름과 예산만 받는다. */
  update(id: string, changes: Pick<CategoryDraft, 'name' | 'budget'>): Promise<void>

  setArchived(id: string, archived: boolean): Promise<void>
}
