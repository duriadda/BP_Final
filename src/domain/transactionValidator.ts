import { formatWon } from '@/utils/formatWon'
import type { Category, CategoryType } from './category'
import { MAX_AMOUNT, MAX_MEMO_LENGTH, type TransactionDraft } from './transaction'
import { firstViolation, toNumericText, type NumericInput, type Rule, type ValidationResult } from './validation'

/** 거래 입력 검증. 규칙 실행 방식은 validation.ts 참고. */

export interface TransactionInput {
  categoryId: string
  amount: NumericInput
  date: string
  memo: string
}

export interface TransactionValidationOptions {
  /** 오늘 날짜 'YYYY-MM-DD'. 미래 날짜 검사에 쓴다(테스트에서 고정할 수 있게 밖에서 받는다). */
  today: string
  /** 수정이면 원래 거래의 항목·구분. 새로 만들 때는 생략한다. */
  original?: { categoryId: string; type: CategoryType }
}

interface RuleContext {
  categoryId: string
  category: Category | undefined
  amountText: string
  date: string
  memo: string // 앞뒤 공백 제거
  options: TransactionValidationOptions
}

type TransactionRule = Rule<RuleContext>

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/** 형식이 맞고 실제로 있는 날짜인지 (2월 30일 등 거절) */
function isRealDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false
  const [y, m, d] = value.split('-').map(Number) as [number, number, number]
  const date = new Date(y, m - 1, d)
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d
}

const categorySelected: TransactionRule = ({ categoryId }) => (categoryId ? null : '예산 항목을 선택해주세요.')

const categoryExists: TransactionRule = ({ category }) =>
  category ? null : '선택한 예산 항목을 찾을 수 없습니다. 새로고침 후 다시 시도해주세요.'

// 이미 보관된 항목에 연결된 대기 거래는 항목을 바꾸지 않는 한 그대로 수정할 수 있다.
const categoryActive: TransactionRule = ({ category, options }) =>
  category?.archived && category.id !== options.original?.categoryId
    ? '보관된 예산 항목에는 거래를 기록할 수 없습니다.'
    : null

// 수입 거래를 지출 항목으로 옮기면 합계가 뒤바뀌므로 막는다.
const typeUnchanged: TransactionRule = ({ category, options }) =>
  options.original && category && category.type !== options.original.type
    ? '수입·지출 구분이 다른 항목으로는 바꿀 수 없습니다.'
    : null

const amountRequired: TransactionRule = ({ amountText }) => (amountText ? null : '금액을 입력해주세요.')

const amountPositiveInteger: TransactionRule = ({ amountText }) => {
  const amount = Number(amountText)
  return Number.isInteger(amount) && amount >= 1 ? null : '금액은 1원 이상의 정수(원)로 입력해주세요.'
}

const amountWithinLimit: TransactionRule = ({ amountText }) =>
  Number(amountText) <= MAX_AMOUNT ? null : `금액은 ${formatWon(MAX_AMOUNT)} 이하로 입력해주세요.`

const dateValid: TransactionRule = ({ date }) => (isRealDate(date) ? null : '거래일을 올바르게 입력해주세요.')

// 'YYYY-MM-DD' 문자열은 사전순 비교가 날짜 순서와 같다.
const dateNotFuture: TransactionRule = ({ date, options }) =>
  date <= options.today ? null : '미래 날짜로는 기록할 수 없습니다.'

const memoRequired: TransactionRule = ({ memo }) => (memo ? null : '거래 내용을 입력해주세요.')

const memoMaxLength: TransactionRule = ({ memo }) =>
  memo.length <= MAX_MEMO_LENGTH ? null : `거래 내용은 ${MAX_MEMO_LENGTH}자 이하로 입력해주세요.`

const RULES: readonly TransactionRule[] = [
  categorySelected,
  categoryExists,
  categoryActive,
  typeUnchanged,
  amountRequired,
  amountPositiveInteger,
  amountWithinLimit,
  dateValid,
  dateNotFuture,
  memoRequired,
  memoMaxLength,
]

/**
 * 거래 입력을 검사하고, 통과하면 저장할 수 있게 정리한 값을 돌려준다.
 * 구분(type)은 입력받지 않고 선택한 예산 항목의 구분을 따른다.
 */
export function validateTransaction(
  input: TransactionInput,
  categories: readonly Category[],
  options: TransactionValidationOptions,
): ValidationResult<TransactionDraft> {
  const ctx: RuleContext = {
    categoryId: input.categoryId,
    category: categories.find((c) => c.id === input.categoryId),
    amountText: toNumericText(input.amount),
    date: input.date.trim(),
    memo: input.memo.trim(),
    options,
  }

  const error = firstViolation(RULES, ctx)
  if (error) return { ok: false, error }

  return {
    ok: true,
    value: {
      categoryId: ctx.categoryId,
      type: ctx.category!.type,
      amount: Number(ctx.amountText),
      date: ctx.date,
      memo: ctx.memo,
    },
  }
}
