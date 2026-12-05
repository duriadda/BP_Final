<script setup lang="ts">
/** 보관된 항목 목록. 접어 두었다가 펼쳐서 복원할 수 있다. */
import { ref } from 'vue'
import { CATEGORY_TYPE_LABEL, type Category } from '@/domain/category'

const props = defineProps<{
  items: Category[]
  restore: (category: Category) => Promise<string | null>
}>()

const restoringId = ref<string | null>(null)
const error = ref('')

async function handleRestore(category: Category) {
  error.value = ''
  restoringId.value = category.id
  try {
    error.value = (await props.restore(category)) ?? ''
  } finally {
    restoringId.value = null
  }
}
</script>

<template>
  <details class="card archived">
    <summary>보관된 항목 {{ items.length }}개</summary>
    <p v-if="error" class="error-text" role="alert">{{ error }}</p>
    <ul class="category-list">
      <li v-for="c in items" :key="c.id">
        <span class="name">{{ c.name }}</span>
        <span class="muted">{{ CATEGORY_TYPE_LABEL[c.type] }}</span>
        <button
          class="btn btn-secondary btn-small"
          :disabled="restoringId === c.id"
          @click="handleRestore(c)"
        >
          복원
        </button>
      </li>
    </ul>
  </details>
</template>

<style scoped>
summary {
  cursor: pointer;
}

.category-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

li {
  display: flex;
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
</style>
