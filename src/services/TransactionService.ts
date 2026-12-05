import type { Category } from '@/domain/category'
import { RuleError } from '@/domain/RuleError'
import { todayString, type Transaction } from '@/domain/transaction'
import { stateOf } from '@/domain/transactionState'
import { validateTransaction, type TransactionInput } from '@/domain/transactionValidator'
import type { Unsubscribe } from '@/repositories/CategoryRepository'
import type { TransactionRepository } from '@/repositories/TransactionRepository'

/**
 * 거래 내역 서비스 규칙을 한곳에 모은다.
 * - 입력 검증(항목·금액·날짜·내용)
 * - 상태에 따른 수정·정산·취소 허용 여부 (판단은 상태 객체에 맡긴다)
 *
 * 항목 존재·보관 여부 검사에 필요한 예산 항목 목록은 호출하는 쪽이 넘긴다.
 */
export class TransactionService {
  constructor(
    private readonly repository: TransactionRepository,
    /** 오늘 날짜를 돌려주는 함수. 테스트에서 날짜를 고정하려고 밖에서 받는다. */
    private readonly today: () => string = todayString,
  ) {}

  subscribe(onChange: (transactions: Transaction[]) => void, onError: (error: unknown) => void): Unsubscribe {
    return this.repository.subscribe(onChange, onError)
  }

  async create(input: TransactionInput, categories: readonly Category[]): Promise<void> {
    const result = validateTransaction(input, categories, { today: this.today() })
    if (!result.ok) throw new RuleError(result.error)
    await this.repository.create(result.value)
  }

  async update(transaction: Transaction, input: TransactionInput, categories: readonly Category[]): Promise<void> {
    const state = stateOf(transaction.status)
    if (!state.canEdit) throw new RuleError(`${state.label} 상태의 거래는 수정할 수 없습니다.`)

    const result = validateTransaction(input, categories, {
      today: this.today(),
      original: { categoryId: transaction.categoryId, type: transaction.type },
    })
    if (!result.ok) throw new RuleError(result.error)

    const { categoryId, amount, date, memo } = result.value
    await this.repository.update(transaction.id, { categoryId, amount, date, memo })
  }

  async settle(transaction: Transaction): Promise<void> {
    const next = stateOf(transaction.status).settle()
    await this.repository.updateStatus(transaction.id, next)
  }

  async cancel(transaction: Transaction): Promise<void> {
    const next = stateOf(transaction.status).cancel()
    await this.repository.updateStatus(transaction.id, next)
  }
}
