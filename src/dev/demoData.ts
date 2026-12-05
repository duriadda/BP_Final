import type { Category, CategoryType } from '@/domain/category'
import type { Transaction, TransactionStatus } from '@/domain/transaction'
import type { Unsubscribe } from '@/repositories/CategoryRepository'
import type { CategoryService } from '@/services/CategoryService'
import type { TransactionService } from '@/services/TransactionService'

/**
 * 시연용 데이터와 넣는 함수.
 *
 * 앱 화면에서 import 하지 않으므로 배포 빌드에 포함되지 않는다. 개발 서버에서 runDemoSeed.ts 로 실행한다.
 * 데이터는 앱의 서비스를 그대로 거쳐 저장하므로 입력 검증과 Security Rules가 똑같이 적용된다.
 *
 * - A(총학생회): 2025학년도 2학기 ~ 2026학년도 2학기 거래. 집행률 정상·주의·초과, 정산 대기·완료·취소,
 *   보관된 항목을 모두 볼 수 있게 구성했다.
 * - B(학과 학생회): 소량. 다른 계정의 데이터가 서로 보이지 않는지 확인하는 용도.
 */

export interface DemoCategory {
  name: string
  type: CategoryType
  budget: number
  /** 거래를 넣은 뒤 보관한다(보관 항목의 과거 지출이 현황에 남는지 보여주기 위해) */
  archiveAfterSeed?: boolean
}

export interface DemoTransaction {
  /** 예산 항목 이름 */
  category: string
  amount: number
  date: string
  /** 데이터셋 안에서 겹치지 않아야 한다(상태 변경 대상을 찾는 데 쓴다) */
  memo: string
  status: TransactionStatus
}

export interface DemoDataset {
  label: string
  categories: DemoCategory[]
  transactions: DemoTransaction[]
}

export const DEMO_A: DemoDataset = {
  label: '총학생회 (시연 계정 A)',
  categories: [
    { name: '행사비', type: 'expense', budget: 1_500_000 },
    { name: '축제 운영비', type: 'expense', budget: 2_500_000 },
    { name: '간식·다과비', type: 'expense', budget: 300_000 },
    { name: '홍보·인쇄비', type: 'expense', budget: 200_000 },
    { name: '운영·사무비', type: 'expense', budget: 250_000 },
    { name: '복지비', type: 'expense', budget: 500_000 },
    { name: '동아리 지원비', type: 'expense', budget: 300_000, archiveAfterSeed: true },
    { name: '학생회비', type: 'income', budget: 0 },
    { name: '학교 지원금', type: 'income', budget: 0 },
    { name: '후원·협찬', type: 'income', budget: 0 },
  ],
  transactions: [
    // 2025학년도 2학기 (2월)
    { category: '학생회비', amount: 300_000, date: '2026-02-26', memo: '신입생 OT 참가비', status: 'settled' },
    { category: '행사비', amount: 250_000, date: '2026-02-27', memo: '신입생 OT 장소 대관', status: 'settled' },
    // 2026학년도 1학기
    { category: '학생회비', amount: 1_200_000, date: '2026-03-04', memo: '1학기 학생회비 (120명)', status: 'settled' },
    { category: '학교 지원금', amount: 1_500_000, date: '2026-03-10', memo: '1학기 학생자치 지원금', status: 'settled' },
    { category: '간식·다과비', amount: 85_000, date: '2026-03-15', memo: '개강총회 다과', status: 'settled' },
    { category: '홍보·인쇄비', amount: 45_000, date: '2026-03-20', memo: '학생회 소개 포스터 인쇄', status: 'settled' },
    { category: '행사비', amount: 600_000, date: '2026-04-11', memo: 'MT 버스 대절', status: 'settled' },
    { category: '간식·다과비', amount: 120_000, date: '2026-04-11', memo: 'MT 간식', status: 'settled' },
    { category: '동아리 지원비', amount: 150_000, date: '2026-04-30', memo: '동아리 박람회 지원', status: 'settled' },
    { category: '후원·협찬', amount: 500_000, date: '2026-05-02', memo: '축제 협찬 (동문회)', status: 'settled' },
    { category: '축제 운영비', amount: 900_000, date: '2026-05-20', memo: '축제 부스 장비 대여', status: 'settled' },
    { category: '축제 운영비', amount: 750_000, date: '2026-05-21', memo: '축제 무대 음향', status: 'settled' },
    { category: '홍보·인쇄비', amount: 60_000, date: '2026-05-21', memo: '축제 현수막', status: 'settled' },
    { category: '복지비', amount: 180_000, date: '2026-06-10', memo: '1학기 시험기간 간식 나눔', status: 'settled' },
    {
      category: '간식·다과비',
      amount: 90_000,
      date: '2026-06-11',
      memo: '시험기간 커피 쿠폰 (주문 취소)',
      status: 'canceled',
    },
    // 2026학년도 2학기
    { category: '학생회비', amount: 1_100_000, date: '2026-09-03', memo: '2학기 학생회비 (110명)', status: 'settled' },
    { category: '학교 지원금', amount: 1_500_000, date: '2026-09-08', memo: '2학기 학생자치 지원금', status: 'settled' },
    { category: '운영·사무비', amount: 65_000, date: '2026-09-15', memo: '사무용품 구입', status: 'settled' },
    { category: '행사비', amount: 400_000, date: '2026-10-14', memo: '체육대회 장소 대여', status: 'settled' },
    { category: '간식·다과비', amount: 75_000, date: '2026-10-14', memo: '체육대회 음료', status: 'settled' },
    { category: '복지비', amount: 190_000, date: '2026-11-20', memo: '2학기 시험기간 간식 나눔', status: 'pending' },
    { category: '홍보·인쇄비', amount: 120_000, date: '2026-11-28', memo: '학생회 선거 공고문 인쇄', status: 'pending' },
    { category: '운영·사무비', amount: 48_000, date: '2026-12-02', memo: '프린터 토너', status: 'pending' },
    { category: '행사비', amount: 200_000, date: '2026-12-03', memo: '종강총회 장소 예약금', status: 'pending' },
  ],
}

export const DEMO_B: DemoDataset = {
  label: '학과 학생회 (시연 계정 B)',
  categories: [
    { name: '학과 행사비', type: 'expense', budget: 300_000 },
    { name: '간식비', type: 'expense', budget: 100_000 },
    { name: '학과 학생회비', type: 'income', budget: 0 },
  ],
  transactions: [
    { category: '학과 학생회비', amount: 400_000, date: '2026-09-05', memo: '2학기 학과 회비', status: 'settled' },
    { category: '학과 행사비', amount: 150_000, date: '2026-10-30', memo: '학과 체육대회 상품', status: 'settled' },
    { category: '간식비', amount: 60_000, date: '2026-11-25', memo: '시험기간 간식', status: 'pending' },
  ],
}

/** 구독해서 조건을 만족하는 첫 목록을 받는다. 저장 직후 최신 목록(id 포함)을 얻는 데 쓴다. */
function firstMatching<T>(
  subscribe: (onChange: (list: T[]) => void, onError: (error: unknown) => void) => Unsubscribe,
  ready: (list: T[]) => boolean,
  timeoutMs = 15_000,
): Promise<T[]> {
  return new Promise((resolve, reject) => {
    let done = false
    let unsubscribe: Unsubscribe | undefined
    const finish = (action: () => void) => {
      if (done) return
      done = true
      clearTimeout(timer)
      action()
      unsubscribe?.()
    }
    const timer = setTimeout(() => finish(() => reject(new Error('목록을 기다리다 시간이 초과됐습니다.'))), timeoutMs)
    unsubscribe = subscribe(
      (list) => {
        if (ready(list)) finish(() => resolve(list))
      },
      (error) => finish(() => reject(error)),
    )
    // 구독 즉시 콜백이 불린 경우(메모리 저장소) 여기서 해제한다
    if (done) unsubscribe()
  })
}

export interface SeedResult {
  categories: number
  transactions: number
}

/**
 * 빈 계정에 데이터셋을 넣는다. 이미 항목이나 거래가 있으면 아무것도 하지 않고 오류를 던진다
 * (거래는 삭제할 수 없으므로 중복으로 넣으면 되돌릴 수 없다).
 *
 * 순서: 항목 생성 → 거래 생성(모두 정산 대기) → 상태 변경(정산·취소) → 항목 보관
 */
export async function seedDemoData(
  categoryService: CategoryService,
  transactionService: TransactionService,
  dataset: DemoDataset,
): Promise<SeedResult> {
  const subscribeCategories = categoryService.subscribe.bind(categoryService)
  const subscribeTransactions = transactionService.subscribe.bind(transactionService)

  const [existingCategories, existingTransactions] = await Promise.all([
    firstMatching<Category>(subscribeCategories, () => true),
    firstMatching<Transaction>(subscribeTransactions, () => true),
  ])
  if (existingCategories.length > 0 || existingTransactions.length > 0) {
    throw new Error('이미 데이터가 있는 계정입니다. 빈 계정에서만 시연 데이터를 넣을 수 있습니다.')
  }

  // 1. 항목: 생성 순서가 화면 표시 순서가 되도록 하나씩 저장한다
  let categories: Category[] = []
  for (const c of dataset.categories) {
    await categoryService.create({ name: c.name, type: c.type, budget: c.budget }, categories)
    categories = await firstMatching<Category>(subscribeCategories, (list) =>
      list.some((x) => x.name === c.name && x.type === c.type),
    )
  }
  const categoryId = (name: string): string => {
    const found = categories.find((c) => c.name === name)
    if (!found) throw new Error(`시연 데이터의 항목 '${name}'을 찾을 수 없습니다.`)
    return found.id
  }

  // 2. 거래: 모두 정산 대기로 만들어진다
  for (const t of dataset.transactions) {
    await transactionService.create(
      { categoryId: categoryId(t.category), amount: t.amount, date: t.date, memo: t.memo },
      categories,
    )
  }
  const transactions = await firstMatching<Transaction>(
    subscribeTransactions,
    (list) => list.length >= dataset.transactions.length,
  )

  // 3. 상태 변경: 상태 규칙(정산 대기 → 정산 완료 / 취소)을 그대로 따른다
  for (const t of dataset.transactions) {
    if (t.status === 'pending') continue
    const saved = transactions.find((x) => x.memo === t.memo)
    if (!saved) throw new Error(`시연 거래 '${t.memo}'를 찾을 수 없습니다.`)
    if (t.status === 'settled') await transactionService.settle(saved)
    else await transactionService.cancel(saved)
  }

  // 4. 보관: 거래를 모두 넣은 뒤에 해야 한다(보관된 항목에는 새 거래를 기록할 수 없다)
  for (const c of dataset.categories) {
    if (!c.archiveAfterSeed) continue
    await categoryService.archive(categories.find((x) => x.name === c.name)!)
  }

  return { categories: dataset.categories.length, transactions: dataset.transactions.length }
}
