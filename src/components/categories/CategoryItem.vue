<script setup lang="ts">
/**
 * 예산 항목 한 줄. 보기 상태와 수정 상태를 오가며, 수정·보관 결과 오류를 이 줄 아래에 표시한다.
 */
import { ref } from 'vue'
import type { Category } from '@/domain/category'
import type { BudgetInput } from '@/domain/categoryValidator'
import { formatWon } from '@/utils/formatWon'

const props = defineProps<{
  category: Category
  update: (category: Category, input: { name: string; budget: BudgetInput }) => Promise<string | null>
  archive: (category: Category) => Promise<string | null>
}>()

const editing = ref(false)
const editName = ref('')
const editBudget = ref<BudgetInput>('')
const busy = ref(false)
const error = ref('')

function startEdit() {
  editName.value = props.category.name
  editBudget.value = props.category.budget
  error.value = ''
  editing.value = true
}

function cancelEdit() {
  editing.value = false
  error.value = ''
}

/** 부모의 작업을 실행하고, 실패 문구를 표시한다. 성공하면 true. */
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
  const ok = await run(() => props.update(props.category, { name: editName.value, budget: editBudget.value }))
  if (ok) editing.value = false
}

function archive() {
  return run(() => props.archive(props.category))
}
</script>

<template>
  <li>
    <template v-if="editing">
      <div class="edit-row">
        <input v-model="editName" type="text" aria-label="항목 이름" />
        <input
          v-if="category.type === 'expense'"
          v-model="editBudget"
          type="number"
          min="0"
          step="1"
          aria-label="배정 예산"
        />
        <button class="btn btn-small" :disabled="busy" @click="save">{{ busy ? '저장 중…' : '저장' }}</button>
        <button class="btn btn-secondary btn-small" :disabled="busy" @click="cancelEdit">취소</button>
      </div>
    </template>
    <template v-else>
      <span class="name">{{ category.name }}</span>
      <span v-if="category.type === 'expense'" class="budget">{{ formatWon(category.budget) }}</span>
      <span class="actions">
        <button class="btn btn-secondary btn-small" :disabled="busy" @click="startEdit">수정</button>
        <button class="btn btn-secondary btn-small" :disabled="busy" @click="archive">보관</button>
      </span>
    </template>
    <p v-if="error" class="error-text item-error" role="alert">{{ error }}</p>
  </li>
</template>

<style scoped>
li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 10px 0;
  border-top: 1px solid var(--border);
}

li:first-child {
  border-top: none;
}

.name {
  flex: 1;
  min-width: 100px;
}

.budget {
  font-variant-numeric: tabular-nums;
}

.actions {
  display: flex;
  gap: 6px;
}

.edit-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  width: 100%;
}

.edit-row input {
  flex: 1;
  min-width: 100px;
  padding: 6px 8px;
}

.item-error {
  width: 100%;
}
</style>
