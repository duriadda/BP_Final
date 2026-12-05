<script setup lang="ts">
/**
 * 새 예산 항목 추가 폼.
 * 입력 상태만 관리하고, 저장은 부모가 넘겨준 create 함수에 맡긴다.
 * create 는 실패하면 오류 문구를, 성공하면 null 을 돌려준다.
 */
import { ref, watch } from 'vue'
import { MAX_NAME_LENGTH, type CategoryType } from '@/domain/category'
import type { BudgetInput, CategoryInput } from '@/domain/categoryValidator'

const props = defineProps<{
  create: (input: CategoryInput) => Promise<string | null>
}>()

const name = ref('')
const type = ref<CategoryType>('expense')
const budget = ref<BudgetInput>('')
const submitting = ref(false)
const error = ref('')

// 입력을 고치기 시작하면 지난 제출의 오류 문구는 더 이상 맞지 않으므로 지운다
watch([name, type, budget], () => {
  error.value = ''
})

async function handleSubmit() {
  error.value = ''
  submitting.value = true
  try {
    const failure = await props.create({ name: name.value, type: type.value, budget: budget.value })
    if (failure) {
      error.value = failure
      return
    }
    name.value = ''
    budget.value = ''
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <form class="card add-form" novalidate @submit.prevent="handleSubmit">
    <div class="form-row">
      <label>
        구분
        <select v-model="type">
          <option value="expense">지출</option>
          <option value="income">수입</option>
        </select>
      </label>
      <label class="grow">
        항목 이름
        <input v-model="name" type="text" :maxlength="MAX_NAME_LENGTH + 5" placeholder="예: 축제 운영비" />
      </label>
      <label v-if="type === 'expense'">
        배정 예산(원)
        <input v-model="budget" type="number" min="0" step="1" placeholder="0" />
      </label>
      <button class="btn" type="submit" :disabled="submitting">{{ submitting ? '추가 중…' : '추가' }}</button>
    </div>
    <p v-if="error" class="error-text" role="alert">{{ error }}</p>
  </form>
</template>

<style scoped>
.add-form {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-end;
}

.grow {
  flex: 1;
  min-width: 160px;
}

select {
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  font-size: 15px;
  background: var(--surface);
}
</style>
