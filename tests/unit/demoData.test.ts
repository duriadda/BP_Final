import { describe, expect, it } from 'vitest'
import { computeExecution } from '@/domain/budgetExecution'
import { periodStrategyOf } from '@/domain/periodStrategy'
import { groupByPeriod, summarize } from '@/domain/transactionSummary'
import { DEMO_A, DEMO_B, seedDemoData, type DemoDataset } from '@/dev/demoData'
import { CategoryService } from '@/services/CategoryService'
import { TransactionService } from '@/services/TransactionService'
import { InMemoryCategoryRepository } from '../fakes/InMemoryCategoryRepository'
import { InMemoryTransactionRepository } from '../fakes/InMemoryTransactionRepository'

// 시연 데이터의 가장 늦은 날짜(12/3) 이후로 고정한다
const TODAY = '2026-12-05'

async function seed(dataset: DemoDataset) {
  const categoryRepo = new InMemoryCategoryRepository()
  const txRepo = new InMemoryTransactionRepository()
  const result = await seedDemoData(
    new CategoryService(categoryRepo),
    new TransactionService(txRepo, () => TODAY),
    dataset,
  )
  return { categoryRepo, txRepo, result }
}

describe.each([DEMO_A, DEMO_B])('$label', (dataset) => {
  it('거래 내용(memo)이 겹치지 않고 모든 거래의 항목이 정의돼 있다', () => {
    const memos = dataset.transactions.map((t) => t.memo)
    expect(new Set(memos).size).toBe(memos.length)
    const names = new Set(dataset.categories.map((c) => c.name))
    for (const t of dataset.transactions) expect(names).toContain(t.category)
  })

  it('앱의 검증 규칙을 모두 통과해 저장되고, 정의한 상태가 된다', async () => {
    const { txRepo, result } = await seed(dataset)
    expect(result).toEqual({ categories: dataset.categories.length, transactions: dataset.transactions.length })
    for (const t of dataset.transactions) {
      expect(txRepo.items.find((x) => x.memo === t.memo)?.status).toBe(t.status)
    }
  })
})

describe('시연 계정 A 데이터로 보여줄 수 있는 것', () => {
  it('합계: 취소 거래(90,000원)를 뺀 수입·지출', async () => {
    const { txRepo } = await seed(DEMO_A)
    expect(summarize(txRepo.items)).toEqual({ income: 6_100_000, expense: 4_238_000, balance: 1_862_000 })
  })

  it('항목별 집행: 정상·주의·초과와 보관 항목이 모두 나온다', async () => {
    const { categoryRepo, txRepo } = await seed(DEMO_A)
    const report = computeExecution(categoryRepo.items, txRepo.items)
    const level = Object.fromEntries(report.rows.map((r) => [r.category.name, r.level]))
    expect(level).toEqual({
      행사비: 'warning', // 1,450,000 / 1,500,000
      '축제 운영비': 'ok', // 1,650,000 / 2,500,000
      '간식·다과비': 'warning', // 280,000 / 300,000 (취소 90,000 제외)
      '홍보·인쇄비': 'over', // 225,000 / 200,000
      '운영·사무비': 'ok', // 113,000 / 250,000
      복지비: 'ok', // 370,000 / 500,000
      '동아리 지원비': 'ok', // 보관됐지만 지출이 있어 표시
    })
    expect(report.rows.find((r) => r.category.name === '동아리 지원비')?.category.archived).toBe(true)
  })

  it('학기별 집계: 세 학기에 걸쳐 나뉜다', async () => {
    const { txRepo } = await seed(DEMO_A)
    const rows = groupByPeriod(txRepo.items, periodStrategyOf('semester'))
    expect(rows.map((r) => [r.key, r.income, r.expense])).toEqual([
      ['2026-2', 2_600_000, 1_098_000],
      ['2026-1', 3_200_000, 2_890_000],
      ['2025-2', 300_000, 250_000],
    ])
  })
})

describe('seedDemoData 안전장치', () => {
  it('이미 데이터가 있는 계정에는 넣지 않는다', async () => {
    const categoryRepo = new InMemoryCategoryRepository()
    const categoryService = new CategoryService(categoryRepo)
    await categoryService.create({ name: '기존 항목', type: 'expense', budget: '' }, [])
    const txRepo = new InMemoryTransactionRepository()

    await expect(
      seedDemoData(categoryService, new TransactionService(txRepo, () => TODAY), DEMO_B),
    ).rejects.toThrow('이미 데이터가 있는 계정입니다.')
    expect(categoryRepo.items).toHaveLength(1)
    expect(txRepo.items).toHaveLength(0)
  })
})
