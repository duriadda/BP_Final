import { describe, expect, it } from 'vitest'
import { toCategory, toNewDocument } from '@/infrastructure/firestore/categoryMapper'

describe('toCategory', () => {
  it('정상 문서를 Category로 바꾼다', () => {
    expect(toCategory('x1', { name: '행사비', type: 'expense', budget: 5000, archived: true })).toEqual({
      id: 'x1',
      name: '행사비',
      type: 'expense',
      budget: 5000,
      archived: true,
    })
  })

  it('누락되거나 잘못된 필드는 안전한 기본값으로 바꾼다', () => {
    expect(toCategory('x2', { type: 'unknown', budget: 'abc', archived: 'yes' })).toEqual({
      id: 'x2',
      name: '',
      type: 'expense',
      budget: 0,
      archived: false,
    })
  })
})

describe('toNewDocument', () => {
  it('보관 해제 상태와 생성·수정 시각을 붙인다', () => {
    const data = toNewDocument({ name: '학생회비', type: 'income', budget: 0 })
    expect(data).toMatchObject({ name: '학생회비', type: 'income', budget: 0, archived: false })
    expect(data.createdAt).toBeDefined()
    expect(data.updatedAt).toBeDefined()
  })
})
