import { formatWon } from '@/utils/formatWon'
import {
  MAX_BUDGET,
  MAX_NAME_LENGTH,
  type Category,
  type CategoryDraft,
  type CategoryType,
} from './category'

/**
 * 예산 항목 입력 검증.
 *
 * 검사 규칙을 작은 함수(Rule)로 나누고 정해진 순서대로 실행해, 처음 실패한 규칙의 문구를 돌려준다.
 * 규칙을 추가·제거할 때 다른 규칙이나 화면 코드를 고치지 않아도 된다.
 */

/**
 * 화면에서 들어오는 배정 예산 값.
 * Vue의 v-model은 type="number" 입력을 숫자로 바꿔 넘기고, 비우거나 숫자로 읽을 수 없으면 문자열을 넘긴다.
 */
export type BudgetInput = string | number | null | undefined

export interface CategoryInput {
  name: string
  type: CategoryType
  budget: BudgetInput
}

export type ValidationResult = { ok: true; value: CategoryDraft } | { ok: false; error: string }

interface RuleContext {
  name: string // 앞뒤 공백을 제거한 이름
  type: CategoryType
  budgetText: string // 앞뒤 공백을 제거한 예산 문자열 (빈 문자열 = 미입력)
  existing: readonly Category[]
  excludeId?: string // 수정 중인 자기 자신은 중복 검사에서 제외
}

type Rule = (ctx: RuleContext) => string | null

const nameRequired: Rule = ({ name }) => (name ? null : '항목 이름을 입력해주세요.')

const nameMaxLength: Rule = ({ name }) =>
  name.length <= MAX_NAME_LENGTH ? null : `항목 이름은 ${MAX_NAME_LENGTH}자 이하로 입력해주세요.`

// 보관된 항목도 포함한다: 복원했을 때 같은 이름이 두 개가 되는 것을 막기 위해서다.
const nameUniqueInType: Rule = ({ name, type, existing, excludeId }) =>
  existing.some((c) => c.id !== excludeId && c.type === type && c.name.trim() === name)
    ? '같은 구분에 이미 있는 이름입니다. (보관된 항목 포함)'
    : null

// 수입 항목은 배정 예산을 쓰지 않으므로 예산 규칙을 건너뛴다.
const budgetIsNonNegativeInteger: Rule = ({ type, budgetText }) => {
  if (type === 'income' || budgetText === '') return null
  const budget = Number(budgetText)
  return Number.isInteger(budget) && budget >= 0 ? null : '배정 예산은 0 이상의 정수(원)로 입력해주세요.'
}

const budgetWithinLimit: Rule = ({ type, budgetText }) => {
  if (type === 'income' || budgetText === '') return null
  return Number(budgetText) <= MAX_BUDGET ? null : `배정 예산은 ${formatWon(MAX_BUDGET)} 이하로 입력해주세요.`
}

const RULES: readonly Rule[] = [
  nameRequired,
  nameMaxLength,
  nameUniqueInType,
  budgetIsNonNegativeInteger,
  budgetWithinLimit,
]

/**
 * 입력값을 검사하고, 통과하면 저장할 수 있게 정리한 값을 돌려준다.
 * - 이름은 앞뒤 공백을 제거한다.
 * - 예산을 비우면 0원, 수입 항목은 항상 0원으로 저장한다.
 */
export function validateCategory(
  input: CategoryInput,
  existing: readonly Category[],
  excludeId?: string,
): ValidationResult {
  const ctx: RuleContext = {
    name: input.name.trim(),
    type: input.type,
    budgetText: input.budget == null ? '' : String(input.budget).trim(),
    existing,
    excludeId,
  }

  for (const rule of RULES) {
    const error = rule(ctx)
    if (error) return { ok: false, error }
  }

  const budget = ctx.type === 'expense' && ctx.budgetText !== '' ? Number(ctx.budgetText) : 0
  return { ok: true, value: { name: ctx.name, type: ctx.type, budget } }
}
