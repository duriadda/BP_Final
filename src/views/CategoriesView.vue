<script setup lang="ts">
/**
 * 예산 항목 관리 화면.
 *
 * 역할 분리 후 구조:
 * - 화면 조립: 이 파일
 * - 작업 실행·결과 안내·되돌리기: commands/categoryCommands + composables/useCommandRunner
 * - 입력·목록 표시: components/categories/*
 * - 목록 구독 상태: composables/useCategories
 * - 서비스 규칙(검증·중복·기본 항목): services/CategoryService, domain/categoryValidator
 * - Firestore 읽기·쓰기: infrastructure/firestore/FirestoreCategoryRepository
 */
import { ref } from 'vue'
import type { Category } from '@/domain/category'
import type { BudgetInput, CategoryInput } from '@/domain/categoryValidator'
import { useAuthStore } from '@/stores/auth'
import { useCategories } from '@/composables/useCategories'
import { useCommandRunner } from '@/composables/useCommandRunner'
import { createCategoryService } from '@/services/createCategoryService'
import {
  ArchiveCategoryCommand,
  CreateCategoryCommand,
  RestoreCategoryCommand,
  SeedDefaultCategoriesCommand,
  UpdateCategoryCommand,
} from '@/commands/categoryCommands'
import CategoryForm from '@/components/categories/CategoryForm.vue'
import CategoryGroup from '@/components/categories/CategoryGroup.vue'
import ArchivedCategoryList from '@/components/categories/ArchivedCategoryList.vue'
import CommandNoticeBar from '@/components/CommandNoticeBar.vue'

const auth = useAuthStore()
const service = createCategoryService(auth.user!.uid)
const { categories, loading, loadError, activeExpense, activeIncome, archived, totalExpenseBudget } =
  useCategories(service)

// 작업은 커맨드로 만들어 실행기에 넘긴다. 결과 안내·되돌리기는 실행기가 처리한다.
const runner = useCommandRunner()
const currentCategories = () => categories.value

const create = (input: CategoryInput) => runner.run(new CreateCategoryCommand(service, input, currentCategories))

const update = (category: Category, input: { name: string; budget: BudgetInput }) =>
  runner.run(new UpdateCategoryCommand(service, category, input, currentCategories))

const archive = (category: Category) => runner.run(new ArchiveCategoryCommand(service, category))

const restore = (category: Category) => runner.run(new RestoreCategoryCommand(service, category))

// ---- 기본 항목 일괄 생성 (목록이 비어 있을 때만) ----
const seeding = ref(false)
const seedError = ref('')

async function handleSeed() {
  seeding.value = true
  seedError.value = (await runner.run(new SeedDefaultCategoriesCommand(service, currentCategories))) ?? ''
  seeding.value = false
}
</script>

<template>
  <section class="page">
    <header class="page-header">
      <h1>예산 항목 관리</h1>
      <p class="muted">수입·지출 항목과 지출 항목별 배정 예산을 관리합니다.</p>
    </header>

    <CategoryForm :create="create" />
    <CommandNoticeBar :notice="runner.notice.value" :can-undo="runner.canUndo.value" @undo="runner.undo" />

    <p v-if="loading" class="muted">불러오는 중…</p>
    <p v-else-if="loadError" class="error-text" role="alert">{{ loadError }}</p>

    <div v-else-if="categories.length === 0" class="card empty">
      <p>아직 예산 항목이 없습니다.</p>
      <p class="muted">학생회에서 자주 쓰는 항목(학생회비, 행사비, 간식·다과비 등)으로 시작할 수 있습니다.</p>
      <button class="btn" :disabled="seeding" @click="handleSeed">
        {{ seeding ? '만드는 중…' : '기본 항목 만들기' }}
      </button>
      <p v-if="seedError" class="error-text" role="alert">{{ seedError }}</p>
    </div>

    <template v-else>
      <div class="columns">
        <CategoryGroup
          title="지출 항목"
          :items="activeExpense"
          :total="totalExpenseBudget"
          :update="update"
          :archive="archive"
        />
        <CategoryGroup title="수입 항목" :items="activeIncome" :update="update" :archive="archive" />
      </div>
      <ArchivedCategoryList v-if="archived.length > 0" :items="archived" :restore="restore" />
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

.columns {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 16px;
}

.empty {
  text-align: center;
}
</style>
