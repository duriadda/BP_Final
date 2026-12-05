<script setup lang="ts">
/** 같은 구분(수입/지출)의 활성 항목 목록 카드. total 을 넘기면 제목 옆에 배정 합계를 표시한다. */
import type { Category } from '@/domain/category'
import type { BudgetInput } from '@/domain/categoryValidator'
import { formatWon } from '@/utils/formatWon'
import CategoryItem from './CategoryItem.vue'

defineProps<{
  title: string
  items: Category[]
  total?: number
  update: (category: Category, input: { name: string; budget: BudgetInput }) => Promise<string | null>
  archive: (category: Category) => Promise<string | null>
}>()
</script>

<template>
  <section class="card">
    <h2>
      {{ title }}
      <span v-if="total !== undefined" class="muted total">배정 합계 {{ formatWon(total) }}</span>
    </h2>
    <p v-if="items.length === 0" class="muted">항목이 없습니다.</p>
    <ul class="category-list">
      <CategoryItem v-for="c in items" :key="c.id" :category="c" :update="update" :archive="archive" />
    </ul>
  </section>
</template>

<style scoped>
h2 {
  margin: 0 0 12px;
  font-size: 18px;
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
}

.total {
  font-weight: 400;
}

.category-list {
  list-style: none;
  margin: 0;
  padding: 0;
}
</style>
