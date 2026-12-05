/**
 * 입력 검증 공통 도구.
 *
 * 검사 규칙을 작은 함수(Rule)로 만들고 정해진 순서대로 실행해, 처음 실패한 규칙의 문구를 돌려준다.
 * 예산 항목·거래 검증이 같은 방식을 쓰므로, 규칙을 추가·제거할 때 다른 규칙이나 화면 코드를 고치지 않아도 된다.
 */

/** 통과하면 null, 실패하면 사용자에게 보여줄 문구를 돌려주는 검사 규칙 */
export type Rule<C> = (ctx: C) => string | null

/** 규칙을 순서대로 실행해 처음 실패한 규칙의 문구를 돌려준다. 모두 통과하면 null. */
export function firstViolation<C>(rules: readonly Rule<C>[], ctx: C): string | null {
  for (const rule of rules) {
    const error = rule(ctx)
    if (error) return error
  }
  return null
}

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string }

/**
 * 화면에서 들어오는 숫자 입력값.
 * Vue의 v-model은 type="number" 입력을 숫자로 바꿔 넘기고, 비우거나 숫자로 읽을 수 없으면 문자열을 넘긴다.
 */
export type NumericInput = string | number | null | undefined

/** 숫자 입력값을 앞뒤 공백을 제거한 문자열로 바꾼다. 비어 있으면 빈 문자열. */
export function toNumericText(value: NumericInput): string {
  return value == null ? '' : String(value).trim()
}
