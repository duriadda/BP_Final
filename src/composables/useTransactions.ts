import { computed, onScopeDispose, ref } from 'vue'
import { sortByRecent, type Transaction } from '@/domain/transaction'
import { summarize } from '@/domain/transactionSummary'
import type { TransactionService } from '@/services/TransactionService'

/**
 * 거래 목록을 구독해 최신순 목록과 합계를 반응형 상태로 제공한다.
 * 컴포넌트가 사라지면 구독도 자동으로 해제한다.
 */
export function useTransactions(service: TransactionService) {
  const transactions = ref<Transaction[]>([])
  const loading = ref(true)
  const loadError = ref('')

  const unsubscribe = service.subscribe(
    (list) => {
      transactions.value = sortByRecent(list)
      loading.value = false
      loadError.value = ''
    },
    (error) => {
      console.error('[transactions] 목록 구독 실패', error)
      loading.value = false
      loadError.value = '거래 내역을 불러오지 못했습니다. 새로고침하거나 다시 로그인해주세요.'
    },
  )
  onScopeDispose(unsubscribe)

  const totals = computed(() => summarize(transactions.value))

  return { transactions, loading, loadError, totals }
}
