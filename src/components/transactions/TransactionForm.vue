<script setup lang="ts">
/**
 * 새 거래 기록 폼.
 * 구분(지출/수입)을 고르면 그 구분의 활성 예산 항목만 선택할 수 있다.
 * 저장은 부모가 넘겨준 create 함수에 맡기고, 실패 문구를 폼 아래에 표시한다.
 */
import { computed, ref, watch } from 'vue'
import { activeByType, CATEGORY_TYPE_LABEL, type Category, type CategoryType } from '@/domain/category'
import { MAX_MEMO_LENGTH, todayString } from '@/domain/transaction'
import type { TransactionInput } from '@/domain/transactionValidator'
import type { NumericInput } from '@/domain/validation'

const props = defineProps<{
  categories: Category[]
  create: (input: TransactionInput) => Promise<string | null>
}>()

const type = ref<CategoryType>('expense')
const categoryId = ref('')
const amount = ref<NumericInput>('')
const date = ref(todayString())
const memo = ref('')
const submitting = ref(false)
const error = ref('')

const options = computed(() => activeByType(props.categories, type.value))
const today = todayString()

// 구분을 바꾸거나 선택한 항목이 보관되면 선택을 비운다
watch(options, (list) => {
  if (!list.some((c) => c.id === categoryId.value)) categoryId.value = ''
})

watch([type, categoryId, amount, date, memo], () => {
  error.value = ''
})

async function handleSubmit() {
  error.value = ''
  submitting.value = true
  try {
    const failure = await props.create({
      categoryId: categoryId.value,
      amount: amount.value,
      date: date.value,
      memo: memo.value,
    })
    if (failure) {
      error.value = failure
      return
    }
    // 같은 항목·날짜로 이어서 기록하는 경우가 많아 금액과 내용만 비운다
    amount.value = ''
    memo.value = ''
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <form class="card tx-form" novalidate @submit.prevent="handleSubmit">
    <div class="type-toggle" role="radiogroup" aria-label="구분">
      <label v-for="t in ['expense', 'income'] as const" :key="t" :class="{ active: type === t }">
        <input v-model="type" type="radio" name="tx-type" :value="t" />
        {{ CATEGORY_TYPE_LABEL[t] }}
      </label>
    </div>

    <div class="form-row">
      <label>
        예산 항목
        <select v-model="categoryId" :disabled="options.length === 0">
          <option value="" disabled>선택</option>
          <option v-for="c in options" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
      </label>
      <label>
        금액(원)
        <input v-model="amount" type="number" min="1" step="1" placeholder="0" />
      </label>
      <label>
        거래일
        <input v-model="date" type="date" :max="today" />
      </label>
      <label class="grow">
        내용
        <input v-model="memo" type="text" :maxlength="MAX_MEMO_LENGTH + 5" placeholder="예: 축제 현수막 인쇄" />
      </label>
      <button class="btn" type="submit" :disabled="submitting">{{ submitting ? '기록 중…' : '기록' }}</button>
    </div>

    <p v-if="options.length === 0" class="muted hint">
      사용할 수 있는 {{ CATEGORY_TYPE_LABEL[type] }} 항목이 없습니다.
      <RouterLink to="/categories">예산 항목 관리</RouterLink>에서 먼저 추가해주세요.
    </p>
    <p v-if="error" class="error-text" role="alert">{{ error }}</p>
  </form>
</template>

<style scoped>
.tx-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.type-toggle {
  display: flex;
  gap: 6px;
}

.type-toggle label {
  padding: 6px 14px;
  border: 1px solid var(--border);
  border-radius: 999px;
  cursor: pointer;
  font-size: 14px;
}

.type-toggle label.active {
  background: var(--primary);
  border-color: var(--primary);
  color: #fff;
}

.type-toggle input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.form-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-end;
}

.grow {
  flex: 1;
  min-width: 180px;
}

select {
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  font-size: 15px;
  background: var(--surface);
  min-width: 140px;
}

.hint {
  margin: 0;
}
</style>
