import { DEFAULT_CATEGORIES, type Category } from '@/domain/category'
import { validateCategory, type BudgetInput, type CategoryInput } from '@/domain/categoryValidator'
import type { CategoryRepository, Unsubscribe } from '@/repositories/CategoryRepository'

/** 서비스 규칙 위반. 문구를 그대로 사용자에게 보여줘도 된다. */
export class CategoryRuleError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CategoryRuleError'
  }
}

/**
 * 예산 항목 관련 서비스 규칙을 한곳에 모은다.
 * 화면은 저장소나 검증 함수를 직접 부르지 않고 이 클래스의 메서드만 호출한다.
 *
 * 중복 검사에 필요한 현재 목록(existing)은 호출하는 쪽이 넘긴다.
 * 이미 화면에 구독 중인 목록이 있으므로 저장소를 한 번 더 읽지 않기 위해서다.
 */
export class CategoryService {
  constructor(private readonly repository: CategoryRepository) {}

  subscribe(onChange: (categories: Category[]) => void, onError: (error: unknown) => void): Unsubscribe {
    return this.repository.subscribe(onChange, onError)
  }

  /** 새 항목을 만들고, 저장한 이름을 돌려준다. */
  async create(input: CategoryInput, existing: readonly Category[]): Promise<string> {
    const result = validateCategory(input, existing)
    if (!result.ok) throw new CategoryRuleError(result.error)
    await this.repository.create(result.value)
    return result.value.name
  }

  /** 이름과 예산만 바꿀 수 있다. 구분(type)은 기존 값을 유지한다. */
  async update(
    category: Category,
    input: { name: string; budget: BudgetInput },
    existing: readonly Category[],
  ): Promise<void> {
    const result = validateCategory({ ...input, type: category.type }, existing, category.id)
    if (!result.ok) throw new CategoryRuleError(result.error)
    await this.repository.update(category.id, { name: result.value.name, budget: result.value.budget })
  }

  /** 거래 내역이 항목을 참조하므로 삭제 대신 보관한다. */
  async archive(category: Category): Promise<void> {
    await this.repository.setArchived(category.id, true)
  }

  async restore(category: Category): Promise<void> {
    await this.repository.setArchived(category.id, false)
  }

  /** 기본 항목은 목록이 비어 있을 때만 만들 수 있다. (중복 생성 방지) */
  async seedDefaults(existing: readonly Category[]): Promise<void> {
    if (existing.length > 0) {
      throw new CategoryRuleError('이미 예산 항목이 있어 기본 항목을 만들 수 없습니다.')
    }
    await this.repository.createMany(DEFAULT_CATEGORIES)
  }
}

/** 서비스 규칙 위반이면 그 문구를, 그 외(네트워크·권한 등)는 fallback 문구를 돌려준다. */
export function toCategoryErrorMessage(error: unknown, fallback: string): string {
  return error instanceof CategoryRuleError ? error.message : fallback
}
