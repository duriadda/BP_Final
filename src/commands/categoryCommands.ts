import type { Category } from '@/domain/category'
import type { BudgetInput, CategoryInput } from '@/domain/categoryValidator'
import type { CategoryService } from '@/services/CategoryService'
import type { Command } from './Command'

/**
 * 예산 항목 작업 커맨드.
 * 중복 검사에 쓰는 목록은 실행 시점의 최신 목록이어야 하므로 값 대신 getter 를 받는다.
 */
type CategoriesGetter = () => readonly Category[]

/** 생성은 되돌리지 않는다(항목은 삭제하지 않고 보관으로만 정리한다). */
export class CreateCategoryCommand implements Command {
  readonly failureMessage = '저장에 실패했습니다. 입력값이나 네트워크를 확인해주세요.'

  constructor(
    private readonly service: CategoryService,
    private readonly input: CategoryInput,
    private readonly categories: CategoriesGetter,
  ) {}

  async execute(): Promise<string> {
    const name = await this.service.create(this.input, this.categories())
    return `'${name}' 항목을 추가했습니다.`
  }
}

/** 수정 전 이름·예산을 기억해 두었다가 되돌린다. */
export class UpdateCategoryCommand implements Command {
  readonly failureMessage = '수정에 실패했습니다. 다시 시도해주세요.'
  private readonly before: { name: string; budget: BudgetInput }

  constructor(
    private readonly service: CategoryService,
    private readonly category: Category,
    private readonly input: { name: string; budget: BudgetInput },
    private readonly categories: CategoriesGetter,
  ) {
    this.before = { name: category.name, budget: category.budget }
  }

  async execute(): Promise<string> {
    await this.service.update(this.category, this.input, this.categories())
    return '수정했습니다.'
  }

  async undo(): Promise<string> {
    await this.service.update(this.category, this.before, this.categories())
    return `'${this.before.name}' 항목을 수정 전으로 되돌렸습니다.`
  }
}

export class ArchiveCategoryCommand implements Command {
  readonly failureMessage = '보관하지 못했습니다. 다시 시도해주세요.'

  constructor(
    private readonly service: CategoryService,
    private readonly category: Category,
  ) {}

  async execute(): Promise<string> {
    await this.service.archive(this.category)
    return `'${this.category.name}' 항목을 보관했습니다.`
  }

  async undo(): Promise<string> {
    await this.service.restore(this.category)
    return `'${this.category.name}' 항목 보관을 취소했습니다.`
  }
}

export class RestoreCategoryCommand implements Command {
  readonly failureMessage = '복원하지 못했습니다. 다시 시도해주세요.'

  constructor(
    private readonly service: CategoryService,
    private readonly category: Category,
  ) {}

  async execute(): Promise<string> {
    await this.service.restore(this.category)
    return `'${this.category.name}' 항목을 복원했습니다.`
  }

  async undo(): Promise<string> {
    await this.service.archive(this.category)
    return `'${this.category.name}' 항목을 다시 보관했습니다.`
  }
}

/** 기본 항목 일괄 생성. 생성이므로 되돌리지 않는다. */
export class SeedDefaultCategoriesCommand implements Command {
  readonly failureMessage = '기본 항목을 만들지 못했습니다. 다시 시도해주세요.'

  constructor(
    private readonly service: CategoryService,
    private readonly categories: CategoriesGetter,
  ) {}

  async execute(): Promise<string> {
    await this.service.seedDefaults(this.categories())
    return '기본 예산 항목을 만들었습니다.'
  }
}
