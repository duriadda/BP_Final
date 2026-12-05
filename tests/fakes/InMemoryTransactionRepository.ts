import type { Transaction, TransactionDraft, TransactionStatus } from '@/domain/transaction'
import type { Unsubscribe } from '@/repositories/CategoryRepository'
import type { TransactionRepository } from '@/repositories/TransactionRepository'

/** 테스트용 메모리 거래 저장소. failNext() 로 다음 쓰기 한 번을 실패시킬 수 있다. */
export class InMemoryTransactionRepository implements TransactionRepository {
  items: Transaction[] = []
  private listeners = new Set<(transactions: Transaction[]) => void>()
  private nextId = 1
  private shouldFail = false

  failNext(): void {
    this.shouldFail = true
  }

  subscribe(onChange: (transactions: Transaction[]) => void): Unsubscribe {
    this.listeners.add(onChange)
    onChange([...this.items])
    return () => this.listeners.delete(onChange)
  }

  async create(draft: TransactionDraft): Promise<void> {
    this.throwIfFailing()
    const id = this.nextId++
    this.items.push({ ...draft, id: `t${id}`, status: 'pending', createdAt: id })
    this.emit()
  }

  async update(id: string, changes: Omit<TransactionDraft, 'type'>): Promise<void> {
    this.throwIfFailing()
    this.items = this.items.map((t) => (t.id === id ? { ...t, ...changes } : t))
    this.emit()
  }

  async updateStatus(id: string, status: TransactionStatus): Promise<void> {
    this.throwIfFailing()
    this.items = this.items.map((t) => (t.id === id ? { ...t, status } : t))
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
