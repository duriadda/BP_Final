import type { Category, CategoryDraft } from '@/domain/category'
import type { CategoryRepository, Unsubscribe } from '@/repositories/CategoryRepository'

/**
 * 테스트용 메모리 저장소. Firestore 대신 배열에 저장한다.
 * failNext() 를 호출하면 다음 쓰기 한 번을 실패시켜 저장 실패 상황을 재현할 수 있다.
 */
export class InMemoryCategoryRepository implements CategoryRepository {
  items: Category[] = []
  private listeners = new Set<(categories: Category[]) => void>()
  private nextId = 1
  private shouldFail = false

  failNext(): void {
    this.shouldFail = true
  }

  subscribe(onChange: (categories: Category[]) => void): Unsubscribe {
    this.listeners.add(onChange)
    onChange([...this.items])
    return () => this.listeners.delete(onChange)
  }

  async create(draft: CategoryDraft): Promise<void> {
    this.throwIfFailing()
    this.items.push({ ...draft, id: `c${this.nextId++}`, archived: false })
    this.emit()
  }

  async createMany(drafts: readonly CategoryDraft[]): Promise<void> {
    this.throwIfFailing()
    for (const draft of drafts) this.items.push({ ...draft, id: `c${this.nextId++}`, archived: false })
    this.emit()
  }

  async update(id: string, changes: Pick<CategoryDraft, 'name' | 'budget'>): Promise<void> {
    this.throwIfFailing()
    this.items = this.items.map((c) => (c.id === id ? { ...c, ...changes } : c))
    this.emit()
  }

  async setArchived(id: string, archived: boolean): Promise<void> {
    this.throwIfFailing()
    this.items = this.items.map((c) => (c.id === id ? { ...c, archived } : c))
    this.emit()
  }

  private throwIfFailing(): void {
    if (this.shouldFail) {
      this.shouldFail = false
      throw new Error('permission-denied')
    }
  }

  private emit(): void {
    for (const listener of this.listeners) listener([...this.items])
  }
}
