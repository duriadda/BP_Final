/**
 * 기간별 집계 기준(Strategy 패턴).
 *
 * "거래일을 어느 기간에 넣을지"와 "그 기간을 어떻게 부를지"만 기준마다 다르고,
 * 묶고 더하는 과정(transactionSummary.groupByPeriod)은 같다.
 * 그래서 달라지는 부분만 전략 객체로 떼어 내고, 집계 함수는 전략을 받아 쓰기만 한다.
 * 새 기준(예: 분기별)을 추가할 때 집계 함수와 화면은 고치지 않는다.
 *
 * 학기 기준: 1학기 3~8월, 2학기 9월~다음 해 2월(방학 포함).
 * 1~2월 거래는 전년도 2학기에 속한다.
 */

export type PeriodId = 'month' | 'semester' | 'academicYear'

export interface PeriodStrategy {
  readonly id: PeriodId
  /** 기준 선택 버튼에 표시할 이름 */
  readonly label: string
  /** 거래일('YYYY-MM-DD') → 기간 키. 키를 사전순으로 정렬하면 시간순이 되도록 만든다. */
  keyOf(date: string): string
  /** 기간 키 → 화면에 보여줄 이름 */
  labelOf(key: string): string
}

function yearMonth(date: string): [number, number] {
  return [Number(date.slice(0, 4)), Number(date.slice(5, 7))]
}

/** 3월에 시작하는 학년도. 1~2월은 전년도에 속한다. */
function academicYearOf(date: string): number {
  const [year, month] = yearMonth(date)
  return month >= 3 ? year : year - 1
}

const monthly: PeriodStrategy = {
  id: 'month',
  label: '월별',
  keyOf: (date) => date.slice(0, 7),
  labelOf: (key) => `${key.slice(0, 4)}년 ${Number(key.slice(5, 7))}월`,
}

const semester: PeriodStrategy = {
  id: 'semester',
  label: '학기별',
  keyOf(date) {
    const [, month] = yearMonth(date)
    const term = month >= 3 && month <= 8 ? 1 : 2
    return `${academicYearOf(date)}-${term}`
  },
  labelOf(key) {
    const [year, term] = key.split('-')
    return term === '1' ? `${year}학년도 1학기 (3~8월)` : `${year}학년도 2학기 (9~2월)`
  },
}

const academicYear: PeriodStrategy = {
  id: 'academicYear',
  label: '학년도별',
  keyOf: (date) => String(academicYearOf(date)),
  labelOf: (key) => `${key}학년도 (${key}.3~${Number(key) + 1}.2)`,
}

export const PERIOD_STRATEGIES: readonly PeriodStrategy[] = [monthly, semester, academicYear]

export function periodStrategyOf(id: PeriodId): PeriodStrategy {
  return PERIOD_STRATEGIES.find((s) => s.id === id) ?? monthly
}
