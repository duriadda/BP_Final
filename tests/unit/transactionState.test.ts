import { describe, expect, it } from 'vitest'
import { RuleError } from '@/domain/RuleError'
import { stateOf } from '@/domain/transactionState'

describe('거래 상태(State)', () => {
  it('정산 대기: 수정·정산·취소 모두 가능하고 합계에 포함된다', () => {
    const s = stateOf('pending')
    expect([s.canEdit, s.canSettle, s.canCancel, s.countsInTotals]).toEqual([true, true, true, true])
    expect(s.settle()).toBe('settled')
    expect(s.cancel()).toBe('canceled')
  })

  it('정산 완료: 수정·재정산은 안 되고 취소만 가능하다', () => {
    const s = stateOf('settled')
    expect([s.canEdit, s.canSettle, s.canCancel, s.countsInTotals]).toEqual([false, false, true, true])
    expect(() => s.settle()).toThrow(RuleError)
    expect(s.cancel()).toBe('canceled')
  })

  it('취소됨: 어떤 변경도 할 수 없고 합계에서 빠진다', () => {
    const s = stateOf('canceled')
    expect([s.canEdit, s.canSettle, s.canCancel, s.countsInTotals]).toEqual([false, false, false, false])
    expect(() => s.settle()).toThrow('취소된 거래는 정산할 수 없습니다.')
    expect(() => s.cancel()).toThrow('이미 취소된 거래입니다.')
  })

  it('can* 속성과 실제 전이 결과가 일치한다', () => {
    for (const status of ['pending', 'settled', 'canceled'] as const) {
      const s = stateOf(status)
      expect(s.canSettle).toBe(!throws(() => s.settle()))
      expect(s.canCancel).toBe(!throws(() => s.cancel()))
    }
  })
})

function throws(fn: () => unknown): boolean {
  try {
    fn()
    return false
  } catch {
    return true
  }
}
