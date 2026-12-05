/** 금액을 '1,234원' 형식으로 표시한다. */
export function formatWon(value: number): string {
  return `${value.toLocaleString('ko-KR')}원`
}
