<script setup lang="ts">
/**
 * 거래 내역 화면: 합계, 기록 폼, 상태별로 거를 수 있는 최신순 목록.
 * 서비스 규칙은 TransactionService·상태 객체에, 데이터 접근은 저장소에 맡긴다.
 */
import { computed, ref } from 'vue'
import type { Transaction, TransactionStatus } from '@/domain/transaction'
import { TRANSACTION_STATES } from '@/domain/transactionState'
import type { TransactionInput } from '@/domain/transactionValidator'
import { useAuthStore } from '@/stores/auth'
import { useCategories } from '@/composables/useCategories'
import { useTransactions } from '@/composables/useTransactions'
import { useCommandRunner } from '@/composables/useCommandRunner'
import { createCategoryService } from '@/services/createCategoryService'
import { createTransactionService } from '@/services/createTransactionService'
import TransactionSummary from '@/components/transactions/TransactionSummary.vue'
import TransactionForm from '@/components/transactions/TransactionForm.vue'
import TransactionItem from '@/components/transactions/TransactionItem.vue'
import CommandNoticeBar from '@/components/CommandNoticeBar.vue'
import {
  CancelTransactionCommand,
  CreateTransactionCommand,
  SettleTransactionCommand,
  UpdateTransactionCommand,
} from '@/commands/transactionCommands'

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

// 작업은 커맨드로 만들어 실행기에 넘긴다. 결과 안내·되돌리기는 실행기가 처리한다.
const runner = useCommandRunner()
const currentCategories = () => categories.value
const findTransaction = (id: string) => transactions.value.find((t) => t.id === id)

const create = (input: TransactionInput) =>
  runner.run(new CreateTransactionCommand(service, input, currentCategories))

const update = (t: Transaction, input: TransactionInput) =>
  runner.run(new UpdateTransactionCommand(service, t, input, currentCategories, findTransaction))

const settle = (t: Transaction) => runner.run(new SettleTransactionCommand(service, t))

const cancel = (t: Transaction) => runner.run(new CancelTransactionCommand(service, t))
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
      <CommandNoticeBar :notice="runner.notice.value" :can-undo="runner.canUndo.value" @undo="runner.undo" />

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
