import { Inject, Injectable } from '@nestjs/common'
import { badRequest, notFound } from '../common/api-error'
import type { MealPlanEntry } from './meal-plan'
import { MEAL_PLAN_STORE, type MealPlanStore } from './meal-plan-store'
import { parseMealPlanDraft, parseRangeQuery } from './meal-plan-validation'

@Injectable()
export class MealPlanService {
  constructor(@Inject(MEAL_PLAN_STORE) private readonly store: MealPlanStore) {}

  list(raw: { from?: string; to?: string }): Promise<MealPlanEntry[]> {
    const { from, to } = parseRangeQuery(raw)
    return this.store.listByRange(from, to)
  }

  async create(body: unknown): Promise<MealPlanEntry> {
    const draft = parseMealPlanDraft(body)
    if (!(await this.store.recipeExists(draft.recipeId))) {
      throw badRequest('Рецепт не найден')
    }
    return this.store.insert(draft, crypto.randomUUID())
  }

  async remove(id: string): Promise<void> {
    if (!(await this.store.remove(id))) {
      throw notFound('Запись плана не найдена')
    }
  }
}
