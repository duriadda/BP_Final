import { getFirebase } from '@/infrastructure/firebase'
import { createCategoryService } from '@/services/createCategoryService'
import { createTransactionService } from '@/services/createTransactionService'
import { DEMO_A, DEMO_B, seedDemoData, type SeedResult } from './demoData'

/**
 * 현재 로그인한 계정에 시연 데이터를 넣는다. (개발 서버 전용)
 *
 * 사용법: `npm run dev` → 시연 계정으로 로그인 → 브라우저 개발자 도구 콘솔에서
 *   const { runDemoSeed } = await import('/src/dev/runDemoSeed.ts')
 *   await runDemoSeed('A')   // B 계정이면 'B'
 *
 * 빈 계정에서만 동작한다. 거래는 삭제할 수 없으니 시연 전용 계정에서만 실행한다.
 */
export async function runDemoSeed(which: 'A' | 'B'): Promise<SeedResult & { account: string }> {
  const user = getFirebase().auth.currentUser
  if (!user) throw new Error('먼저 시연 계정으로 로그인해주세요.')

  const dataset = which === 'A' ? DEMO_A : DEMO_B
  const result = await seedDemoData(createCategoryService(user.uid), createTransactionService(user.uid), dataset)
  return { ...result, account: `${dataset.label} / ${user.email ?? user.uid}` }
}
