<script setup lang="ts">
/**
 * 예산 현황 화면: 전체 합계, 항목별 예산 집행률, 기간별 집계.
 * 저장된 예산 항목·거래를 읽어 계산만 하고, 데이터를 바꾸지 않는다.
 */
import { computed } from 'vue'
import { computeExecution } from '@/domain/budgetExecution'
import { useAuthStore } from '@/stores/auth'
import { useCategories } from '@/composables/useCategories'
import { useTransactions } from '@/composables/useTransactions'
import { createCategoryService } from '@/services/createCategoryService'
import { createTransactionService } from '@/services/createTransactionService'
import TransactionSummary from '@/components/transactions/TransactionSummary.vue'
import BudgetExecutionTable from '@/components/report/BudgetExecutionTable.vue'
import PeriodSummaryTable from '@/components/report/PeriodSummaryTable.vue'

const uid = useAuthStore().user!.uid
const { categories, loading: categoriesLoading, loadError: categoriesError } = useCategories(
  createCategoryService(uid),
)
const {
  transactions,
  loading: transactionsLoading,
  loadError: transactionsError,
  totals,
} = useTransactions(createTransactionService(uid))

const loading = computed(() => categoriesLoading.value || transactionsLoading.value)
const loadError = computed(() => categoriesError.value || transactionsError.value)
const execution = computed(() => computeExecution(categories.value, transactions.value))
</script>

<template>
  <section class="page">
    <header class="page-header">
      <h1>예산 현황</h1>
      <p class="muted">항목별 예산 집행률과 기간별 수입·지출을 확인합니다. 취소된 거래는 모든 집계에서 빠집니다.</p>
    </header>

    <p v-if="loading" class="muted">불러오는 중…</p>
    <p v-else-if="loadError" class="error-text" role="alert">{{ loadError }}</p>

    <template v-else>
      <TransactionSummary :totals="totals" />
      <BudgetExecutionTable :report="execution" />
      <PeriodSummaryTable :transactions="transactions" />
    </template>
  </section>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.page-header h1 {
  margin: 0 0 4px;
}

.page-header p {
  margin: 0;
}
</style>
