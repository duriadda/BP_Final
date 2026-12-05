import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_CATEGORIES } from '@/domain/category'
import { CategoryRuleError, CategoryService, toCategoryErrorMessage } from '@/services/CategoryService'
import { InMemoryCategoryRepository } from '../fakes/InMemoryCategoryRepository'

let repository: InMemoryCategoryRepository
let service: CategoryService

beforeEach(() => {
  repository = new InMemoryCategoryRepository()
  service = new CategoryService(repository)
})

describe('CategoryService', () => {
  it('검증을 통과한 항목만 저장하고 저장된 이름을 돌려준다', async () => {
    await expect(service.create({ name: ' 행사비 ', type: 'expense', budget: 10_000 }, [])).resolves.toBe('행사비')
    expect(repository.items).toEqual([{ id: 'c1', name: '행사비', type: 'expense', budget: 10_000, archived: false }])
  })

  it('검증에 실패하면 저장하지 않고 CategoryRuleError 를 던진다', async () => {
    await expect(service.create({ name: '', type: 'expense', budget: '' }, [])).rejects.toBeInstanceOf(
      CategoryRuleError,
    )
    expect(repository.items).toEqual([])
  })

  it('수정 시 구분은 기존 값을 유지하고 중복 검사에서 자기 자신을 제외한다', async () => {
    await service.create({ name: '행사비', type: 'expense', budget: 1000 }, [])
    const [category] = repository.items
    await service.update(category!, { name: '행사비', budget: '2000' }, repository.items)
    expect(repository.items[0]).toMatchObject({ name: '행사비', type: 'expense', budget: 2000 })
  })

  it('다른 항목과 이름이 겹치게 수정할 수 없다', async () => {
    await service.create({ name: '행사비', type: 'expense', budget: '' }, [])
    await service.create({ name: '복지비', type: 'expense', budget: '' }, repository.items)
    const welfare = repository.items[1]!
    await expect(service.update(welfare, { name: '행사비', budget: '' }, repository.items)).rejects.toThrow(
      '같은 구분에 이미 있는 이름입니다.',
    )
    expect(repository.items[1]!.name).toBe('복지비')
  })

  it('보관한 항목을 복원할 수 있다', async () => {
    await service.create({ name: '행사비', type: 'expense', budget: '' }, [])
    const category = repository.items[0]!
    await service.archive(category)
    expect(repository.items[0]!.archived).toBe(true)
    await service.restore(category)
    expect(repository.items[0]!.archived).toBe(false)
  })

  it('목록이 비어 있을 때만 기본 항목을 만든다', async () => {
    await service.seedDefaults([])
    expect(repository.items).toHaveLength(DEFAULT_CATEGORIES.length)
    await expect(service.seedDefaults(repository.items)).rejects.toBeInstanceOf(CategoryRuleError)
    expect(repository.items).toHaveLength(DEFAULT_CATEGORIES.length)
  })

  it('저장소 쓰기가 실패하면 오류를 그대로 전달한다', async () => {
    repository.failNext()
    await expect(service.create({ name: '행사비', type: 'expense', budget: '' }, [])).rejects.toThrow(
      'permission-denied',
    )
    expect(repository.items).toEqual([])
  })

  it('구독하면 현재 목록과 이후 변경을 전달받는다', async () => {
    const received: number[] = []
    const unsubscribe = service.subscribe((list) => received.push(list.length), () => {})
    await service.create({ name: '행사비', type: 'expense', budget: '' }, [])
    unsubscribe()
    await service.create({ name: '복지비', type: 'expense', budget: '' }, repository.items)
    expect(received).toEqual([0, 1])
  })
})

describe('toCategoryErrorMessage', () => {
  it('서비스 규칙 위반은 그 문구를, 그 외 오류는 기본 문구를 돌려준다', () => {
    expect(toCategoryErrorMessage(new CategoryRuleError('규칙 위반'), '기본')).toBe('규칙 위반')
    expect(toCategoryErrorMessage(new Error('permission-denied'), '기본')).toBe('기본')
  })
})
