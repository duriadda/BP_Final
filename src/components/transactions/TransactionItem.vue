<script setup lang="ts">
/**
 * 거래 한 줄. 상태 객체(stateOf)가 허용하는 작업 버튼만 보여준다.
 * 취소는 되돌릴 수 없으므로 한 번 더 확인한다(브라우저 confirm 창 대신 줄 안에서 확인).
 */
import { computed, ref } from 'vue'
import type { Category } from '@/domain/category'
import { MAX_MEMO_LENGTH, todayString, type Transaction } from '@/domain/transaction'
import { stateOf } from '@/domain/transactionState'
import type { TransactionInput } from '@/domain/transactionValidator'
import type { NumericInput } from '@/domain/validation'
import { formatWon } from '@/utils/formatWon'

const props = defineProps<{
  transaction: Transaction
  categories: Category[]
  update: (transaction: Transaction, input: TransactionInput) => Promise<string | null>
  settle: (transaction: Transaction) => Promise<string | null>
  cancel: (transaction: Transaction) => Promise<string | null>
}>()

const state = computed(() => stateOf(props.transaction.status))
const category = computed(() => props.categories.find((c) => c.id === props.transaction.categoryId))
const categoryName = computed(() => {
  if (!category.value) return '(알 수 없는 항목)'
  return category.value.archived ? `${category.value.name} (보관됨)` : category.value.name
})

// 수정할 때 고를 수 있는 항목: 같은 구분의 활성 항목 + 현재 항목(보관됐더라도 유지할 수 있게)
const editOptions = computed(() =>
  props.categories.filter(
    (c) => c.type === props.transaction.type && (!c.archived || c.id === props.transaction.categoryId),
  ),
)

const editing = ref(false)
const confirmingCancel = ref(false)
const editCategoryId = ref('')
const editAmount = ref<NumericInput>('')
const editDate = ref('')
const editMemo = ref('')
const busy = ref(false)
const error = ref('')
const today = todayString()

function startEdit() {
  editCategoryId.value = props.transaction.categoryId
  editAmount.value = props.transaction.amount
  editDate.value = props.transaction.date
  editMemo.value = props.transaction.memo
  error.value = ''
  confirmingCancel.value = false
  editing.value = true
}

/** 부모의 작업을 실행하고 실패 문구를 표시한다. 성공하면 true. */
async function run(task: () => Promise<string | null>): Promise<boolean> {
  error.value = ''
  busy.value = true
  try {
    const failure = await task()
    if (failure) error.value = failure
    return !failure
  } finally {
    busy.value = false
  }
}

async function save() {
  const ok = await run(() =>
    props.update(props.transaction, {
      categoryId: editCategoryId.value,
      amount: editAmount.value,
      date: editDate.value,
      memo: editMemo.value,
    }),
  )
  if (ok) editing.value = false
}

function settle() {
  return run(() => props.settle(props.transaction))
}

async function confirmCancel() {
  const ok = await run(() => props.cancel(props.transaction))
  if (ok) confirmingCancel.value = false
}
</script>

<template>
  <li :class="['tx', transaction.status]">
    <template v-if="editing">
      <div class="edit-row">
        <select v-model="editCategoryId" aria-label="예산 항목">
          <option v-for="c in editOptions" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
        <input v-model="editAmount" type="number" min="1" step="1" aria-label="금액" />
        <input v-model="editDate" type="date" :max="today" aria-label="거래일" />
        <input v-model="editMemo" type="text" :maxlength="MAX_MEMO_LENGTH + 5" aria-label="내용" class="grow" />
        <button class="btn btn-small" :disabled="busy" @click="save">{{ busy ? '저장 중…' : '저장' }}</button>
        <button class="btn btn-secondary btn-small" :disabled="busy" @click="editing = false">취소</button>
      </div>
    </template>

    <template v-else>
      <span class="date">{{ transaction.date }}</span>
      <span class="main">
        <span class="memo">{{ transaction.memo }}</span>
        <span class="muted">{{ categoryName }}</span>
      </span>
      <span :class="['amount', transaction.type]">
        {{ transaction.type === 'income' ? '+' : '−' }}{{ formatWon(transaction.amount) }}
      </span>
      <span :class="['badge', transaction.status]">{{ state.label }}</span>

      <span v-if="confirmingCancel" class="actions confirm">
        <span class="muted">취소하면 되돌릴 수 없습니다.</span>
        <button class="btn btn-danger btn-small" :disabled="busy" @click="confirmCancel">거래 취소</button>
        <button class="btn btn-secondary btn-small" :disabled="busy" @click="confirmingCancel = false">
          돌아가기
        </button>
      </span>
      <span v-else class="actions">
        <button v-if="state.canEdit" class="btn btn-secondary btn-small" :disabled="busy" @click="startEdit">
          수정
        </button>
        <button v-if="state.canSettle" class="btn btn-secondary btn-small" :disabled="busy" @click="settle">
          정산 완료
        </button>
        <button
          v-if="state.canCancel"
          class="btn btn-secondary btn-small"
          :disabled="busy"
          @click="confirmingCancel = true"
        >
          취소
        </button>
      </span>
    </template>

    <p v-if="error" class="error-text item-error" role="alert">{{ error }}</p>
  </li>
</template>

<style scoped>
.tx {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
  padding: 12px 0;
  border-top: 1px solid var(--border);
}

.tx:first-child {
  border-top: none;
}

.tx.canceled .memo,
.tx.canceled .amount {
  text-decoration: line-through;
  color: var(--muted);
}

.date {
  font-variant-numeric: tabular-nums;
  color: var(--muted);
  font-size: 14px;
  min-width: 88px;
}

.main {
  flex: 1;
  min-width: 160px;
  display: flex;
  flex-direction: column;
}

.amount {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}

.amount.income {
  color: #1b7f3b;
}

.badge {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid var(--border);
}

.badge.pending {
  background: #fff7e0;
  border-color: #f0d68a;
}

.badge.settled {
  background: #e6f4ea;
  border-color: #a8d5b5;
}

.badge.canceled {
  color: var(--muted);
}

.actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.btn-danger {
  background: var(--danger);
}

.edit-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  width: 100%;
}

.edit-row input,
.edit-row select {
  padding: 6px 8px;
  border: 1px solid var(--border);
  border-radius: 6px;
}

.edit-row .grow {
  flex: 1;
  min-width: 140px;
}

.item-error {
  width: 100%;
}
</style>
