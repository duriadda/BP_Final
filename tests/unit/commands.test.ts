import { beforeEach, describe, expect, it } from 'vitest'
import type { Command } from '@/commands/Command'
import {
  ArchiveCategoryCommand,
  CreateCategoryCommand,
  RestoreCategoryCommand,
  UpdateCategoryCommand,
} from '@/commands/categoryCommands'
import {
  CancelTransactionCommand,
  CreateTransactionCommand,
  SettleTransactionCommand,
  UpdateTransactionCommand,
} from '@/commands/transactionCommands'
import { UNDO_FAILURE_MESSAGE, useCommandRunner } from '@/composables/useCommandRunner'
import { RuleError } from '@/domain/RuleError'
import { CategoryService } from '@/services/CategoryService'
import { TransactionService } from '@/services/TransactionService'
import { InMemoryCategoryRepository } from '../fakes/InMemoryCategoryRepository'
import { InMemoryTransactionRepository } from '../fakes/InMemoryTransactionRepository'

let categoryRepo: InMemoryCategoryRepository
let categoryService: CategoryService
let txRepo: InMemoryTransactionRepository
let txService: TransactionService
const categories = () => categoryRepo.items
const findTx = (id: string) => txRepo.items.find((t) => t.id === id)
/** 인터페이스 기준으로 undo 구현 여부를 본다 */
const undoOf = (command: Command) => command.undo

beforeEach(async () => {
  categoryRepo = new InMemoryCategoryRepository()
  categoryService = new CategoryService(categoryRepo)
  txRepo = new InMemoryTransactionRepository()
  txService = new TransactionService(txRepo, () => '2026-12-05')
  await categoryService.create({ name: '행사비', type: 'expense', budget: 100_000 }, [])
})

describe('예산 항목 커맨드', () => {
  it('보관 커맨드는 되돌리면 복원된다', async () => {
    const command = new ArchiveCategoryCommand(categoryService, categoryRepo.items[0]!)
    expect(await command.execute()).toBe("'행사비' 항목을 보관했습니다.")
    expect(categoryRepo.items[0]!.archived).toBe(true)
    await command.undo()
    expect(categoryRepo.items[0]!.archived).toBe(false)
  })

  it('복원 커맨드는 되돌리면 다시 보관된다', async () => {
    await categoryService.archive(categoryRepo.items[0]!)
    const command = new RestoreCategoryCommand(categoryService, categoryRepo.items[0]!)
    await command.execute()
    await command.undo()
    expect(categoryRepo.items[0]!.archived).toBe(true)
  })

  it('수정 커맨드는 되돌리면 수정 전 이름·예산으로 돌아간다', async () => {
    const command = new UpdateCategoryCommand(
      categoryService,
      categoryRepo.items[0]!,
      { name: '축제비', budget: 300_000 },
      categories,
    )
    await command.execute()
    expect(categoryRepo.items[0]).toMatchObject({ name: '축제비', budget: 300_000 })
    expect(await command.undo()).toBe("'행사비' 항목을 수정 전으로 되돌렸습니다.")
    expect(categoryRepo.items[0]).toMatchObject({ name: '행사비', budget: 100_000 })
  })

  it('수정을 되돌릴 때도 최신 목록으로 중복을 검사한다', async () => {
    const command = new UpdateCategoryCommand(categoryService, categoryRepo.items[0]!, { name: '축제비', budget: '' }, categories)
    await command.execute()
    // 그사이 원래 이름을 다른 항목이 차지함
    await categoryService.create({ name: '행사비', type: 'expense', budget: '' }, categoryRepo.items)
    await expect(command.undo()).rejects.toBeInstanceOf(RuleError)
  })

  it('생성 커맨드는 되돌릴 수 없다', () => {
    expect(undoOf(new CreateCategoryCommand(categoryService, { name: 'x', type: 'expense', budget: '' }, categories))).toBeUndefined()
  })
})

describe('거래 커맨드', () => {
  const input = { categoryId: 'c1', amount: 10_000, date: '2026-12-01', memo: '음료' }

  it('수정 커맨드는 아직 정산 대기면 되돌릴 수 있다', async () => {
    await new CreateTransactionCommand(txService, input, categories).execute()
    const command = new UpdateTransactionCommand(txService, txRepo.items[0]!, { ...input, amount: 20_000 }, categories, findTx)
    await command.execute()
    expect(txRepo.items[0]!.amount).toBe(20_000)
    await command.undo()
    expect(txRepo.items[0]!.amount).toBe(10_000)
  })

  it('그사이 정산 완료됐다면 수정 되돌리기를 거절한다', async () => {
    await new CreateTransactionCommand(txService, input, categories).execute()
    const command = new UpdateTransactionCommand(txService, txRepo.items[0]!, { ...input, amount: 20_000 }, categories, findTx)
    await command.execute()
    await txService.settle(txRepo.items[0]!)
    await expect(command.undo()).rejects.toThrow('정산 완료 상태의 거래는 수정할 수 없습니다.')
    expect(txRepo.items[0]!.amount).toBe(20_000)
  })

  it('정산·취소 커맨드는 되돌릴 수 없다(상태 규칙)', async () => {
    await txService.create(input, categories())
    expect(undoOf(new SettleTransactionCommand(txService, txRepo.items[0]!))).toBeUndefined()
    expect(undoOf(new CancelTransactionCommand(txService, txRepo.items[0]!))).toBeUndefined()
  })
})

/** 실행기 동작만 보기 위한 가짜 커맨드 */
function fakeCommand(options: { fail?: unknown; undoable?: boolean; undoFail?: unknown } = {}) {
  const calls: string[] = []
  const command: Command = {
    failureMessage: '기본 실패 문구',
    async execute() {
      calls.push('execute')
      if (options.fail) throw options.fail
      return '완료했습니다.'
    },
  }
  if (options.undoable) {
    command.undo = async () => {
      calls.push('undo')
      if (options.undoFail) throw options.undoFail
      return '되돌렸습니다.'
    }
  }
  return { command, calls }
}

describe('useCommandRunner (실행기)', () => {
  it('성공하면 null 을 돌려주고 성공 안내를 남긴다', async () => {
    const runner = useCommandRunner()
    expect(await runner.run(fakeCommand().command)).toBeNull()
    expect(runner.notice.value).toEqual({ kind: 'success', text: '완료했습니다.' })
  })

  it('규칙 위반은 그 문구를, 다른 실패는 커맨드의 실패 문구를 돌려주고 안내를 비운다', async () => {
    const runner = useCommandRunner()
    expect(await runner.run(fakeCommand({ fail: new RuleError('규칙 위반') }).command)).toBe('규칙 위반')
    expect(await runner.run(fakeCommand({ fail: new Error('network') }).command)).toBe('기본 실패 문구')
    expect(runner.notice.value).toBeNull()
  })

  it('되돌릴 수 있는 커맨드가 성공했을 때만 되돌리기를 허용한다', async () => {
    const runner = useCommandRunner()
    await runner.run(fakeCommand().command)
    expect(runner.canUndo.value).toBe(false)
    await runner.run(fakeCommand({ undoable: true }).command)
    expect(runner.canUndo.value).toBe(true)
    await runner.run(fakeCommand({ undoable: true, fail: new Error('x') }).command)
    expect(runner.canUndo.value).toBe(false)
  })

  it('되돌리기는 한 번만 실행된다', async () => {
    const runner = useCommandRunner()
    const { command, calls } = fakeCommand({ undoable: true })
    await runner.run(command)
    await runner.undo()
    await runner.undo()
    expect(calls).toEqual(['execute', 'undo'])
    expect(runner.notice.value).toEqual({ kind: 'success', text: '되돌렸습니다.' })
    expect(runner.canUndo.value).toBe(false)
  })

  it('새 작업이 실행되면 이전 작업은 되돌릴 수 없다', async () => {
    const runner = useCommandRunner()
    const first = fakeCommand({ undoable: true })
    await runner.run(first.command)
    await runner.run(fakeCommand().command)
    await runner.undo()
    expect(first.calls).toEqual(['execute'])
  })

  it('되돌리기에 실패하면 오류 안내를 남긴다', async () => {
    const runner = useCommandRunner()
    await runner.run(fakeCommand({ undoable: true, undoFail: new Error('network') }).command)
    await runner.undo()
    expect(runner.notice.value).toEqual({ kind: 'error', text: UNDO_FAILURE_MESSAGE })
  })
})
