<script setup lang="ts">
/**
 * 예산 항목 관리 화면.
 *
 * 역할 분리 후 구조:
 * - 화면 조립과 결과 안내: 이 파일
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
import { toCategoryErrorMessage } from '@/services/CategoryService'
import { createCategoryService } from '@/services/createCategoryService'
import CategoryForm from '@/components/categories/CategoryForm.vue'
import CategoryGroup from '@/components/categories/CategoryGroup.vue'
import ArchivedCategoryList from '@/components/categories/ArchivedCategoryList.vue'

const auth = useAuthStore()
const service = createCategoryService(auth.user!.uid)
const { categories, loading, loadError, activeExpense, activeIncome, archived, totalExpenseBudget } =
  useCategories(service)

const notice = ref('')

/**
 * 작업을 실행하고 결과를 정리한다.
 * 성공하면 안내 문구를 표시하고 null, 실패하면 화면에 보여줄 오류 문구를 돌려준다.
 */
async function run(task: () => Promise<string>, fallback: string): Promise<string | null> {
  notice.value = ''
  try {
    notice.value = await task()
    return null
  } catch (error) {
    return toCategoryErrorMessage(error, fallback)
  }
}

const create = (input: CategoryInput) =>
  run(
    async () => `'${await service.create(input, categories.value)}' 항목을 추가했습니다.`,
    '저장에 실패했습니다. 입력값이나 네트워크를 확인해주세요.',
  )

const update = (category: Category, input: { name: string; budget: BudgetInput }) =>
  run(async () => {
    await service.update(category, input, categories.value)
    return '수정했습니다.'
  }, '수정에 실패했습니다. 다시 시도해주세요.')

const archive = (category: Category) =>
  run(async () => {
    await service.archive(category)
    return `'${category.name}' 항목을 보관했습니다.`
  }, '보관하지 못했습니다. 다시 시도해주세요.')

const restore = (category: Category) =>
  run(async () => {
    await service.restore(category)
    return `'${category.name}' 항목을 복원했습니다.`
  }, '복원하지 못했습니다. 다시 시도해주세요.')

// ---- 기본 항목 일괄 생성 (목록이 비어 있을 때만) ----
const seeding = ref(false)
const seedError = ref('')

async function handleSeed() {
  seeding.value = true
  seedError.value =
    (await run(async () => {
      await service.seedDefaults(categories.value)
      return '기본 예산 항목을 만들었습니다.'
    }, '기본 항목을 만들지 못했습니다. 다시 시도해주세요.')) ?? ''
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
    <!-- 안내가 나타나고 사라질 때 아래 목록이 밀리지 않도록 자리를 항상 차지한다 -->
    <p class="success-text notice" role="status">{{ notice }}</p>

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

.notice {
  min-height: 20px;
  line-height: 20px;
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
