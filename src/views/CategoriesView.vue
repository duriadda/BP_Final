<script setup lang="ts">
/**
 * 예산 항목(카테고리) 관리 화면 — MVP "변경 전" 버전.
 *
 * 비교 자료로 남기기 위해 화면 표시, 입력 검증, 중복 검사, 금액 형식화,
 * Firestore 읽기·쓰기를 모두 이 컴포넌트 하나에 넣었다.
 * 이후 리팩터링에서 Repository / Adapter / Validator 등으로 분리한다.
 */
import { computed, onUnmounted, ref } from 'vue'
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore'
import { getFirebase } from '@/infrastructure/firebase'
import { useAuthStore } from '@/stores/auth'

type CategoryType = 'income' | 'expense'

interface Category {
  id: string
  name: string
  type: CategoryType
  budget: number
  archived: boolean
}

const MAX_NAME_LENGTH = 20
const MAX_BUDGET = 1_000_000_000

const DEFAULT_CATEGORIES: Array<Omit<Category, 'id' | 'archived'>> = [
  { name: '학생회비', type: 'income', budget: 0 },
  { name: '학교 지원금', type: 'income', budget: 0 },
  { name: '후원·협찬', type: 'income', budget: 0 },
  { name: '행사비', type: 'expense', budget: 0 },
  { name: '간식·다과비', type: 'expense', budget: 0 },
  { name: '홍보·인쇄비', type: 'expense', budget: 0 },
  { name: '운영·사무비', type: 'expense', budget: 0 },
  { name: '복지비', type: 'expense', budget: 0 },
]

const auth = useAuthStore()
const { db } = getFirebase()
const uid = auth.user!.uid
const categoriesRef = collection(db, 'users', uid, 'categories')

// ---- 목록 구독 ----
const categories = ref<Category[]>([])
const loading = ref(true)
const loadError = ref('')

const unsubscribe: Unsubscribe = onSnapshot(
  query(categoriesRef, orderBy('createdAt')),
  (snapshot) => {
    categories.value = snapshot.docs.map((d) => {
      const data = d.data()
      return {
        id: d.id,
        name: String(data.name ?? ''),
        type: data.type === 'income' ? 'income' : 'expense',
        budget: Number(data.budget ?? 0),
        archived: Boolean(data.archived),
      }
    })
    loading.value = false
    loadError.value = ''
  },
  () => {
    loading.value = false
    loadError.value = '예산 항목을 불러오지 못했습니다. 새로고침하거나 다시 로그인해주세요.'
  },
)
onUnmounted(unsubscribe)

const activeIncome = computed(() => categories.value.filter((c) => !c.archived && c.type === 'income'))
const activeExpense = computed(() => categories.value.filter((c) => !c.archived && c.type === 'expense'))
const archived = computed(() => categories.value.filter((c) => c.archived))
const totalExpenseBudget = computed(() => activeExpense.value.reduce((sum, c) => sum + c.budget, 0))

function formatWon(value: number): string {
  return `${value.toLocaleString('ko-KR')}원`
}

// ---- 입력 검증 (화면 안에 직접 작성) ----
function validate(name: string, type: CategoryType, budgetText: string, excludeId?: string): string | null {
  const trimmed = name.trim()
  if (!trimmed) return '항목 이름을 입력해주세요.'
  if (trimmed.length > MAX_NAME_LENGTH) return `항목 이름은 ${MAX_NAME_LENGTH}자 이하로 입력해주세요.`

  const duplicated = categories.value.some(
    (c) => c.id !== excludeId && c.type === type && c.name.trim() === trimmed,
  )
  if (duplicated) return '같은 구분에 이미 있는 이름입니다. (보관된 항목 포함)'

  if (budgetText.trim() !== '') {
    const budget = Number(budgetText)
    if (!Number.isInteger(budget) || budget < 0) return '배정 예산은 0 이상의 정수(원)로 입력해주세요.'
    if (budget > MAX_BUDGET) return `배정 예산은 ${formatWon(MAX_BUDGET)} 이하로 입력해주세요.`
  }
  return null
}

// ---- 새 항목 추가 ----
const newName = ref('')
const newType = ref<CategoryType>('expense')
const newBudget = ref('')
const creating = ref(false)
const formError = ref('')
const notice = ref('')

async function handleCreate() {
  formError.value = ''
  notice.value = ''
  const error = validate(newName.value, newType.value, newBudget.value)
  if (error) {
    formError.value = error
    return
  }

  creating.value = true
  try {
    await addDoc(categoriesRef, {
      name: newName.value.trim(),
      type: newType.value,
      // 수입 항목은 배정 예산을 쓰지 않으므로 0으로 저장한다
      budget: newType.value === 'expense' && newBudget.value.trim() ? Number(newBudget.value) : 0,
      archived: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    notice.value = `'${newName.value.trim()}' 항목을 추가했습니다.`
    newName.value = ''
    newBudget.value = ''
  } catch {
    formError.value = '저장에 실패했습니다. 입력값이나 네트워크를 확인해주세요.'
  } finally {
    creating.value = false
  }
}

// ---- 기본 항목 일괄 생성 (목록이 비어 있을 때만) ----
const seeding = ref(false)

async function handleSeed() {
  formError.value = ''
  seeding.value = true
  try {
    const batch = writeBatch(db)
    for (const c of DEFAULT_CATEGORIES) {
      batch.set(doc(categoriesRef), {
        ...c,
        archived: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    }
    await batch.commit()
    notice.value = '기본 예산 항목을 만들었습니다.'
  } catch {
    formError.value = '기본 항목을 만들지 못했습니다. 다시 시도해주세요.'
  } finally {
    seeding.value = false
  }
}

// ---- 수정 ----
const editingId = ref<string | null>(null)
const editName = ref('')
const editBudget = ref('')
const savingEdit = ref(false)
const editError = ref('')

function startEdit(c: Category) {
  editingId.value = c.id
  editName.value = c.name
  editBudget.value = String(c.budget)
  editError.value = ''
}

function cancelEdit() {
  editingId.value = null
  editError.value = ''
}

async function saveEdit(c: Category) {
  const error = validate(editName.value, c.type, editBudget.value, c.id)
  if (error) {
    editError.value = error
    return
  }
  savingEdit.value = true
  try {
    await updateDoc(doc(categoriesRef, c.id), {
      name: editName.value.trim(),
      budget: c.type === 'expense' && editBudget.value.trim() ? Number(editBudget.value) : 0,
      updatedAt: serverTimestamp(),
    })
    editingId.value = null
    notice.value = '수정했습니다.'
  } catch {
    editError.value = '수정에 실패했습니다. 다시 시도해주세요.'
  } finally {
    savingEdit.value = false
  }
}

// ---- 보관 / 복원 ----
// 거래 내역이 항목을 참조하므로 삭제 대신 보관(비활성화)한다.
const togglingId = ref<string | null>(null)

async function setArchived(c: Category, value: boolean) {
  formError.value = ''
  togglingId.value = c.id
  try {
    await updateDoc(doc(categoriesRef, c.id), { archived: value, updatedAt: serverTimestamp() })
    notice.value = value ? `'${c.name}' 항목을 보관했습니다.` : `'${c.name}' 항목을 복원했습니다.`
  } catch {
    formError.value = '변경에 실패했습니다. 다시 시도해주세요.'
  } finally {
    togglingId.value = null
  }
}
</script>

<template>
  <section class="page">
    <header class="page-header">
      <h1>예산 항목 관리</h1>
      <p class="muted">수입·지출 항목과 지출 항목별 배정 예산을 관리합니다.</p>
    </header>

    <!-- 추가 폼 -->
    <form class="card add-form" @submit.prevent="handleCreate" novalidate>
      <div class="form-row">
        <label>
          구분
          <select v-model="newType">
            <option value="expense">지출</option>
            <option value="income">수입</option>
          </select>
        </label>
        <label class="grow">
          항목 이름
          <input v-model="newName" type="text" :maxlength="MAX_NAME_LENGTH + 5" placeholder="예: 축제 운영비" />
        </label>
        <label v-if="newType === 'expense'">
          배정 예산(원)
          <input v-model="newBudget" type="number" min="0" step="1" placeholder="0" />
        </label>
        <button class="btn" type="submit" :disabled="creating">{{ creating ? '추가 중…' : '추가' }}</button>
      </div>
      <p v-if="formError" class="error-text" role="alert">{{ formError }}</p>
      <p v-else-if="notice" class="success-text" role="status">{{ notice }}</p>
    </form>

    <!-- 상태별 표시 -->
    <p v-if="loading" class="muted">불러오는 중…</p>
    <p v-else-if="loadError" class="error-text" role="alert">{{ loadError }}</p>

    <div v-else-if="categories.length === 0" class="card empty">
      <p>아직 예산 항목이 없습니다.</p>
      <p class="muted">학생회에서 자주 쓰는 항목(학생회비, 행사비, 간식·다과비 등)으로 시작할 수 있습니다.</p>
      <button class="btn" :disabled="seeding" @click="handleSeed">
        {{ seeding ? '만드는 중…' : '기본 항목 만들기' }}
      </button>
    </div>

    <template v-else>
      <div class="columns">
        <section
          v-for="group in [
            { key: 'expense', title: '지출 항목', items: activeExpense },
            { key: 'income', title: '수입 항목', items: activeIncome },
          ]"
          :key="group.key"
          class="card"
        >
          <h2>
            {{ group.title }}
            <span v-if="group.key === 'expense'" class="muted total">배정 합계 {{ formatWon(totalExpenseBudget) }}</span>
          </h2>
          <p v-if="group.items.length === 0" class="muted">항목이 없습니다.</p>
          <ul class="category-list">
            <li v-for="c in group.items" :key="c.id">
              <template v-if="editingId === c.id">
                <div class="edit-row">
                  <input v-model="editName" type="text" aria-label="항목 이름" />
                  <input
                    v-if="c.type === 'expense'"
                    v-model="editBudget"
                    type="number"
                    min="0"
                    step="1"
                    aria-label="배정 예산"
                  />
                  <button class="btn btn-small" :disabled="savingEdit" @click="saveEdit(c)">
                    {{ savingEdit ? '저장 중…' : '저장' }}
                  </button>
                  <button class="btn btn-secondary btn-small" :disabled="savingEdit" @click="cancelEdit">취소</button>
                </div>
                <p v-if="editError" class="error-text" role="alert">{{ editError }}</p>
              </template>
              <template v-else>
                <span class="name">{{ c.name }}</span>
                <span v-if="c.type === 'expense'" class="budget">{{ formatWon(c.budget) }}</span>
                <span class="actions">
                  <button class="btn btn-secondary btn-small" @click="startEdit(c)">수정</button>
                  <button
                    class="btn btn-secondary btn-small"
                    :disabled="togglingId === c.id"
                    @click="setArchived(c, true)"
                  >
                    보관
                  </button>
                </span>
              </template>
            </li>
          </ul>
        </section>
      </div>

      <details v-if="archived.length > 0" class="card archived">
        <summary>보관된 항목 {{ archived.length }}개</summary>
        <ul class="category-list">
          <li v-for="c in archived" :key="c.id">
            <span class="name">{{ c.name }}</span>
            <span class="muted">{{ c.type === 'income' ? '수입' : '지출' }}</span>
            <span class="actions">
              <button
                class="btn btn-secondary btn-small"
                :disabled="togglingId === c.id"
                @click="setArchived(c, false)"
              >
                복원
              </button>
            </span>
          </li>
        </ul>
      </details>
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

.add-form {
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

.columns {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 16px;
}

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

.category-list li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 10px 0;
  border-top: 1px solid var(--border);
}

.category-list li:first-child {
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

.empty {
  text-align: center;
}

.archived summary {
  cursor: pointer;
}
</style>
