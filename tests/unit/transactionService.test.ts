import { beforeEach, describe, expect, it } from 'vitest'
import type { Category } from '@/domain/category'
import { RuleError } from '@/domain/RuleError'
import type { TransactionInput } from '@/domain/transactionValidator'
import { TransactionService } from '@/services/TransactionService'
import { InMemoryTransactionRepository } from '../fakes/InMemoryTransactionRepository'

const categories: Category[] = [
  { id: 'event', name: '행사비', type: 'expense', budget: 100_000, archived: false },
  { id: 'print', name: '홍보·인쇄비', type: 'expense', budget: 50_000, archived: false },
]
const input: TransactionInput = { categoryId: 'event', amount: 20_000, date: '2026-12-01', memo: '축제 음료' }

let repository: InMemoryTransactionRepository
let service: TransactionService

beforeEach(() => {
  repository = new InMemoryTransactionRepository()
  service = new TransactionService(repository, () => '2026-12-05')
})

async function createOne() {
  await service.create(input, categories)
  return repository.items[0]!
}

describe('TransactionService', () => {
  it('새 거래는 정산 대기 상태로 저장된다', async () => {
    const t = await createOne()
    expect(t).toMatchObject({ categoryId: 'event', type: 'expense', amount: 20_000, status: 'pending' })
  })

  it('검증에 실패하면 저장하지 않는다', async () => {
    await expect(service.create({ ...input, date: '2026-12-31' }, categories)).rejects.toBeInstanceOf(RuleError)
    expect(repository.items).toEqual([])
  })

  it('정산 대기 거래는 수정할 수 있다', async () => {
    const t = await createOne()
    await service.update(t, { ...input, categoryId: 'print', amount: '25000' }, categories)
    expect(repository.items[0]).toMatchObject({ categoryId: 'print', amount: 25_000, type: 'expense' })
  })

  it('정산 완료된 거래는 수정할 수 없고 저장소를 호출하지 않는다', async () => {
    await createOne()
    await service.settle(repository.items[0]!)
    const settled = repository.items[0]!
    await expect(service.update(settled, { ...input, amount: 1 }, categories)).rejects.toThrow(
      '정산 완료 상태의 거래는 수정할 수 없습니다.',
    )
    expect(repository.items[0]!.amount).toBe(20_000)
  })

  it('대기 → 정산 완료 → 취소 순서로 바꿀 수 있다', async () => {
    await createOne()
    await service.settle(repository.items[0]!)
    expect(repository.items[0]!.status).toBe('settled')
    await service.cancel(repository.items[0]!)
    expect(repository.items[0]!.status).toBe('canceled')
  })

  it('취소된 거래는 다시 정산하거나 취소할 수 없다', async () => {
    await createOne()
    await service.cancel(repository.items[0]!)
    const canceled = repository.items[0]!
    await expect(service.settle(canceled)).rejects.toBeInstanceOf(RuleError)
    await expect(service.cancel(canceled)).rejects.toBeInstanceOf(RuleError)
    expect(repository.items[0]!.status).toBe('canceled')
  })

  it('저장소 쓰기가 실패하면 오류를 그대로 전달한다', async () => {
    const t = await createOne()
    repository.failNext()
    await expect(service.settle(t)).rejects.toThrow('permission-denied')
    expect(repository.items[0]!.status).toBe('pending')
  })
})
