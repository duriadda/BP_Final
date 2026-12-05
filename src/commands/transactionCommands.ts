import type { Category } from '@/domain/category'
import { RuleError } from '@/domain/RuleError'
import type { Transaction } from '@/domain/transaction'
import type { TransactionInput } from '@/domain/transactionValidator'
import type { TransactionService } from '@/services/TransactionService'
import type { Command } from './Command'

/**
 * 거래 작업 커맨드.
 * 정산·취소는 상태 규칙상 되돌릴 수 없으므로 undo 를 구현하지 않는다(transactionState.ts 참고).
 */
type CategoriesGetter = () => readonly Category[]
/** 되돌리는 시점의 최신 거래를 찾는다(그사이 정산됐으면 되돌리기를 막기 위해서). */
type TransactionFinder = (id: string) => Transaction | undefined

export class CreateTransactionCommand implements Command {
  readonly failureMessage = '기록하지 못했습니다. 입력값이나 네트워크를 확인해주세요.'

  constructor(
    private readonly service: TransactionService,
    private readonly input: TransactionInput,
    private readonly categories: CategoriesGetter,
  ) {}

  async execute(): Promise<string> {
    await this.service.create(this.input, this.categories())
    return '거래를 기록했습니다.'
  }
}

/** 수정 전 내용을 기억해 두었다가, 아직 정산 대기 상태일 때만 되돌린다. */
export class UpdateTransactionCommand implements Command {
  readonly failureMessage = '수정하지 못했습니다. 다시 시도해주세요.'
  private readonly before: TransactionInput

  constructor(
    private readonly service: TransactionService,
    private readonly transaction: Transaction,
    private readonly input: TransactionInput,
    private readonly categories: CategoriesGetter,
    private readonly findTransaction: TransactionFinder,
  ) {
    const { categoryId, amount, date, memo } = transaction
    this.before = { categoryId, amount, date, memo }
  }

  async execute(): Promise<string> {
    await this.service.update(this.transaction, this.input, this.categories())
    return '거래를 수정했습니다.'
  }

  async undo(): Promise<string> {
    const current = this.findTransaction(this.transaction.id)
    if (!current) throw new RuleError('거래를 찾을 수 없어 되돌리지 못했습니다.')
    // 상태 확인(정산 완료면 거절)은 서비스가 최신 거래 기준으로 한다
    await this.service.update(current, this.before, this.categories())
    return `'${this.before.memo}' 거래를 수정 전으로 되돌렸습니다.`
  }
}

export class SettleTransactionCommand implements Command {
  readonly failureMessage = '정산 처리하지 못했습니다. 다시 시도해주세요.'

  constructor(
    private readonly service: TransactionService,
    private readonly transaction: Transaction,
  ) {}

  async execute(): Promise<string> {
    await this.service.settle(this.transaction)
    return `'${this.transaction.memo}' 거래를 정산 완료했습니다.`
  }
}

export class CancelTransactionCommand implements Command {
  readonly failureMessage = '취소하지 못했습니다. 다시 시도해주세요.'

  constructor(
    private readonly service: TransactionService,
    private readonly transaction: Transaction,
  ) {}

  async execute(): Promise<string> {
    await this.service.cancel(this.transaction)
    return `'${this.transaction.memo}' 거래를 취소했습니다.`
  }
}
