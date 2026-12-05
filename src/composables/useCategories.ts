import { computed, onScopeDispose, ref } from 'vue'
import { activeByType, archivedOnly, totalBudget, type Category } from '@/domain/category'
import type { CategoryService } from '@/services/CategoryService'

/**
 * 예산 항목 목록을 구독해 화면에서 쓸 반응형 상태로 제공한다.
 * 컴포넌트가 사라지면 구독도 자동으로 해제한다.
 */
export function useCategories(service: CategoryService) {
  const categories = ref<Category[]>([])
  const loading = ref(true)
  const loadError = ref('')

  const unsubscribe = service.subscribe(
    (list) => {
      categories.value = list
      loading.value = false
      loadError.value = ''
    },
    (error) => {
      // 사용자에게는 안내 문구만 보여주고, 원인(권한 거절·인덱스 누락 등)은 콘솔에 남긴다
      console.error('[categories] 목록 구독 실패', error)
      loading.value = false
      loadError.value = '예산 항목을 불러오지 못했습니다. 새로고침하거나 다시 로그인해주세요.'
    },
  )
  onScopeDispose(unsubscribe)

  const activeExpense = computed(() => activeByType(categories.value, 'expense'))
  const activeIncome = computed(() => activeByType(categories.value, 'income'))
  const archived = computed(() => archivedOnly(categories.value))
  const totalExpenseBudget = computed(() => totalBudget(activeExpense.value))

  return { categories, loading, loadError, activeExpense, activeIncome, archived, totalExpenseBudget }
}
