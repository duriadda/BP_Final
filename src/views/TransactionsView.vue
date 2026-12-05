<script setup lang="ts">
/**
 * 거래 내역 화면: 합계, 기록 폼, 상태별로 거를 수 있는 최신순 목록.
 * 서비스 규칙은 TransactionService·상태 객체에, 데이터 접근은 저장소에 맡긴다.
 */
import { computed, ref } from 'vue'
import { toUserMessage } from '@/domain/RuleError'
import type { Transaction, TransactionStatus } from '@/domain/transaction'
import { TRANSACTION_STATES } from '@/domain/transactionState'
import type { TransactionInput } from '@/domain/transactionValidator'
import { useAuthStore } from '@/stores/auth'
import { useCategories } from '@/composables/useCategories'
import { useTransactions } from '@/composables/useTransactions'
import { createCategoryService } from '@/services/createCategoryService'
import { createTransactionService } from '@/services/createTransactionService'
import TransactionSummary from '@/components/transactions/TransactionSummary.vue'
import TransactionForm from '@/components/transactions/TransactionForm.vue'
import TransactionItem from '@/components/transactions/TransactionItem.vue'

const auth = useAuthStore()
const uid = auth.user!.uid
const { categories, loading: categoriesLoading, loadError: categoriesError } = useCategories(
  createCategoryService(uid),
)
const service = createTransactionService(uid)
const { transactions, loading: transactionsLoading, loadError: transactionsError, totals } = useTransactions(service)

const loading = computed(() => categoriesLoading.value || transactionsLoading.value)
const loadError = computed(() => categoriesError.value || transactionsError.value)

const statusFilter = ref<TransactionStatus | 'all'>('all')
const visible = computed(() =>
  statusFilter.value === 'all' ? transactions.value : transactions.value.filter((t) => t.status === statusFilter.value),
)

const notice = ref('')

/** 작업을 실행하고, 성공하면 안내 문구를 표시하고 null, 실패하면 오류 문구를 돌려준다. */
async function run(task: () => Promise<void>, success: string, fallback: string): Promise<string | null> {
  notice.value = ''
  try {
    await task()
    notice.value = success
    return null
  } catch (error) {
    return toUserMessage(error, fallback)
  }
}

const create = (input: TransactionInput) =>
  run(() => service.create(input, categories.value), '거래를 기록했습니다.', '기록하지 못했습니다. 입력값이나 네트워크를 확인해주세요.')

const update = (t: Transaction, input: TransactionInput) =>
  run(() => service.update(t, input, categories.value), '거래를 수정했습니다.', '수정하지 못했습니다. 다시 시도해주세요.')

const settle = (t: Transaction) =>
  run(() => service.settle(t), `'${t.memo}' 거래를 정산 완료했습니다.`, '정산 처리하지 못했습니다. 다시 시도해주세요.')

const cancel = (t: Transaction) =>
  run(() => service.cancel(t), `'${t.memo}' 거래를 취소했습니다.`, '취소하지 못했습니다. 다시 시도해주세요.')
</script>

<template>
  <section class="page">
    <header class="page-header">
      <h1>거래 내역</h1>
      <p class="muted">수입·지출을 기록하고 영수증 확인이 끝나면 정산 완료로 바꿉니다. 취소한 거래는 합계에서 빠집니다.</p>
    </header>

    <p v-if="loading" class="muted">불러오는 중…</p>
    <p v-else-if="loadError" class="error-text" role="alert">{{ loadError }}</p>

    <template v-else>
      <TransactionSummary :totals="totals" />
      <TransactionForm :categories="categories" :create="create" />
      <!-- 안내가 나타나고 사라질 때 아래 목록이 밀리지 않도록 자리를 항상 차지한다 -->
      <p class="success-text notice" role="status">{{ notice }}</p>

      <section class="card">
        <div class="list-header">
          <h2>거래 목록</h2>
          <label class="filter">
            상태
            <select v-model="statusFilter">
              <option value="all">전체</option>
              <option v-for="s in TRANSACTION_STATES" :key="s.status" :value="s.status">{{ s.label }}</option>
            </select>
          </label>
        </div>

        <p v-if="transactions.length === 0" class="muted">아직 기록한 거래가 없습니다. 위 폼에서 첫 거래를 기록해보세요.</p>
        <p v-else-if="visible.length === 0" class="muted">이 상태의 거래가 없습니다.</p>
        <ul class="tx-list">
          <TransactionItem
            v-for="t in visible"
            :key="t.id"
            :transaction="t"
            :categories="categories"
            :update="update"
            :settle="settle"
            :cancel="cancel"
          />
        </ul>
      </section>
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

.notice {
  min-height: 20px;
  line-height: 20px;
}

.list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

h2 {
  margin: 0;
  font-size: 18px;
}

.filter {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.filter select {
  padding: 6px 10px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
}

.tx-list {
  list-style: none;
  margin: 0;
  padding: 0;
}
</style>
