import { describe, expect, it } from 'vitest'
import type { Category } from '@/domain/category'
import { validateCategory } from '@/domain/categoryValidator'

const existing: Category[] = [
  { id: 'a', name: '행사비', type: 'expense', budget: 100_000, archived: false },
  { id: 'b', name: '복지비', type: 'expense', budget: 0, archived: true },
  { id: 'c', name: '학생회비', type: 'income', budget: 0, archived: false },
]

describe('validateCategory', () => {
  it('통과하면 이름 공백을 제거하고 예산을 숫자로 정리한다', () => {
    expect(validateCategory({ name: '  축제 운영비 ', type: 'expense', budget: '50000' }, existing)).toEqual({
      ok: true,
      value: { name: '축제 운영비', type: 'expense', budget: 50_000 },
    })
  })

  it('v-model 이 숫자로 넘긴 예산도 처리한다', () => {
    const result = validateCategory({ name: '축제 운영비', type: 'expense', budget: 30_000 }, existing)
    expect(result).toEqual({ ok: true, value: { name: '축제 운영비', type: 'expense', budget: 30_000 } })
  })

  it('예산을 비우면 0원으로 저장한다', () => {
    for (const budget of ['', '   ', null, undefined]) {
      const result = validateCategory({ name: '새 항목', type: 'expense', budget }, existing)
      expect(result).toEqual({ ok: true, value: { name: '새 항목', type: 'expense', budget: 0 } })
    }
  })

  it('수입 항목은 예산 입력을 무시하고 0원으로 저장한다', () => {
    const result = validateCategory({ name: '후원금', type: 'income', budget: 'abc' }, existing)
    expect(result).toEqual({ ok: true, value: { name: '후원금', type: 'income', budget: 0 } })
  })

  it('이름이 비어 있거나 20자를 넘으면 거절한다', () => {
    expect(validateCategory({ name: '   ', type: 'expense', budget: '' }, existing)).toEqual({
      ok: false,
      error: '항목 이름을 입력해주세요.',
    })
    expect(validateCategory({ name: 'ㄱ'.repeat(20), type: 'expense', budget: '' }, existing).ok).toBe(true)
    expect(validateCategory({ name: 'ㄱ'.repeat(21), type: 'expense', budget: '' }, existing)).toEqual({
      ok: false,
      error: '항목 이름은 20자 이하로 입력해주세요.',
    })
  })

  it('같은 구분에 같은 이름이 있으면 보관된 항목이라도 거절한다', () => {
    expect(validateCategory({ name: ' 행사비 ', type: 'expense', budget: '' }, existing).ok).toBe(false)
    expect(validateCategory({ name: '복지비', type: 'expense', budget: '' }, existing)).toEqual({
      ok: false,
      error: '같은 구분에 이미 있는 이름입니다. (보관된 항목 포함)',
    })
  })

  it('구분이 다르면 같은 이름을 허용한다', () => {
    expect(validateCategory({ name: '학생회비', type: 'expense', budget: '' }, existing).ok).toBe(true)
  })

  it('수정할 때 자기 자신과는 중복으로 보지 않는다', () => {
    expect(validateCategory({ name: '행사비', type: 'expense', budget: 5 }, existing, 'a').ok).toBe(true)
  })

  it('음수·소수·숫자가 아닌 예산을 거절한다', () => {
    for (const budget of ['-1', '1.5', 'abc', -100, 0.5]) {
      expect(validateCategory({ name: '새 항목', type: 'expense', budget }, existing)).toEqual({
        ok: false,
        error: '배정 예산은 0 이상의 정수(원)로 입력해주세요.',
      })
    }
  })

  it('예산 상한(10억 원)을 넘으면 거절한다', () => {
    expect(validateCategory({ name: '새 항목', type: 'expense', budget: 1_000_000_000 }, existing).ok).toBe(true)
    expect(validateCategory({ name: '새 항목', type: 'expense', budget: 1_000_000_001 }, existing)).toEqual({
      ok: false,
      error: '배정 예산은 1,000,000,000원 이하로 입력해주세요.',
    })
  })

  it('여러 규칙을 어기면 앞선 규칙(이름)의 오류를 먼저 알려준다', () => {
    expect(validateCategory({ name: '', type: 'expense', budget: '-1' }, existing)).toEqual({
      ok: false,
      error: '항목 이름을 입력해주세요.',
    })
  })
})
