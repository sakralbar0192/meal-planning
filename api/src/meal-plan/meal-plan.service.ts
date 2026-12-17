import { Inject, Injectable } from '@nestjs/common'
import { badRequest, notFound } from '../common/api-error'
import { isProductEntryDraft, type MealPlanEntry } from './meal-plan'
import { MEAL_PLAN_STORE, type MealPlanStore } from './meal-plan-store'
import {
  isPastCalendarDate,
  parseMealPlanDraft,
  parseMealPlanEntryPatch,
  parseMealPlanMove,
  parseRangeQuery,
} from './meal-plan-validation'

@Injectable()
export class MealPlanService {
  constructor(@Inject(MEAL_PLAN_STORE) private readonly store: MealPlanStore) {}

  list(raw: { from?: string; to?: string }): Promise<MealPlanEntry[]> {
    const { from, to } = parseRangeQuery(raw)
    return this.store.listByRange(from, to)
  }

  async create(body: unknown): Promise<MealPlanEntry> {
    const draft = parseMealPlanDraft(body)
    if (isProductEntryDraft(draft)) {
      if (!(await this.store.productExists(draft.productId))) {
        throw badRequest('Продукт не найден')
      }
      return this.store.insert(draft, crypto.randomUUID())
    }

    if (!(await this.store.recipeExists(draft.recipeId))) {
      throw badRequest('Рецепт не найден')
    }
    return this.store.insert(draft, crypto.randomUUID())
  }

  async patch(id: string, body: unknown): Promise<MealPlanEntry> {
    if (body === null || typeof body !== 'object' || Array.isArray(body)) {
      throw badRequest('Тело запроса должно быть объектом')
    }
    const record = body as Record<string, unknown>
    const hasMove = 'date' in record || 'slot' in record || 'position' in record
    const hasEntryPatch = 'role' in record || 'quantity' in record

    if (hasMove && hasEntryPatch) {
      throw badRequest('Нельзя совмещать перенос и изменение роли или количества')
    }
    if (hasMove) {
      return this.move(id, body)
    }
    if (hasEntryPatch) {
      return this.updateEntry(id, body)
    }
    throw badRequest('Укажите поля переноса или role/quantity')
  }

  async move(id: string, body: unknown): Promise<MealPlanEntry> {
    const draft = parseMealPlanMove(body)
    const entry = await this.store.findById(id)
    if (!entry) {
      throw notFound('Запись плана не найдена')
    }
    if (isPastCalendarDate(entry.date)) {
      throw badRequest('Нельзя изменить прошедший день')
    }
    const moved = await this.store.move(id, draft)
    if (!moved) {
      throw notFound('Запись плана не найдена')
    }
    return moved
  }

  async updateEntry(id: string, body: unknown): Promise<MealPlanEntry> {
    const patch = parseMealPlanEntryPatch(body)
    const entry = await this.store.findById(id)
    if (!entry) {
      throw notFound('Запись плана не найдена')
    }
    if (isPastCalendarDate(entry.date)) {
      throw badRequest('Нельзя изменить прошедший день')
    }
    if (entry.kind !== 'product') {
      throw badRequest('Роль и количество можно менять только у продукта')
    }
    const updated = await this.store.updateEntry(id, patch)
    if (!updated) {
      throw notFound('Запись плана не найдена')
    }
    return updated
  }

  async remove(id: string): Promise<void> {
    const entry = await this.store.findById(id)
    if (!entry) {
      throw notFound('Запись плана не найдена')
    }
    if (isPastCalendarDate(entry.date)) {
      throw badRequest('Нельзя изменить прошедший день')
    }
    if (!(await this.store.remove(id))) {
      throw notFound('Запись плана не найдена')
    }
  }
}
