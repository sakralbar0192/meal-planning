import { Inject, Injectable } from '@nestjs/common'
import { badRequest, notFound } from '../common/api-error'
import { isMainEntry, isProductEntryDraft, type MealPlanEntry } from './meal-plan'
import { hasServingPatch, nextMainServing, servingFromEntry } from './meal-plan-serving'
import { MEAL_PLAN_STORE, type MealPlanStore } from './meal-plan-store'
import {
  parseMealPlanDraft,
  parseMealPlanEntryPatch,
  parseMealPlanMove,
  parseRangeQuery,
} from './meal-plan-validation'
import { isSlotPast } from './slot-deadline'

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
    const hasEntryPatch =
      'role' in record ||
      'quantity' in record ||
      'servingMode' in record ||
      'portions' in record ||
      'eaterMemberIds' in record

    if (hasMove && hasEntryPatch) {
      throw badRequest('Нельзя совмещать перенос и изменение записи')
    }
    if (hasMove) {
      return this.move(id, body)
    }
    if (hasEntryPatch) {
      return this.updateEntry(id, body)
    }
    throw badRequest('Укажите поля переноса, role, quantity или режим порций')
  }

  async move(id: string, body: unknown): Promise<MealPlanEntry> {
    const draft = parseMealPlanMove(body)
    const entry = await this.store.findById(id)
    if (!entry) {
      throw notFound('Запись плана не найдена')
    }
    if (isSlotPast(entry.date, entry.slot)) {
      throw badRequest('Нельзя изменить прошедший слот')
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
    if (isSlotPast(entry.date, entry.slot)) {
      throw badRequest('Нельзя изменить прошедший слот')
    }
    if (entry.kind !== 'product' && (patch.role !== undefined || patch.quantity !== undefined)) {
      throw badRequest('Роль и количество можно менять только у продукта')
    }

    const nextRole = entry.kind === 'product' ? (patch.role ?? entry.role) : entry.role
    if (nextRole === 'side' && hasServingPatch(patch)) {
      throw badRequest('Режим порций или едоков задаётся только у основного блюда')
    }
    if (nextRole === 'main') {
      const fallback =
        entry.kind === 'recipe' ? ((await this.store.recipeServings(entry.recipe.id)) ?? 1) : 1
      const serving = nextMainServing(
        isMainEntry(entry) ? servingFromEntry(entry) : null,
        patch,
        fallback,
      )
      if (serving.servingMode === 'eaters') {
        if (!(await this.store.familyMembersExist(serving.eaterMemberIds))) {
          throw badRequest('Член семьи не найден')
        }
      }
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
    if (isSlotPast(entry.date, entry.slot)) {
      throw badRequest('Нельзя изменить прошедший слот')
    }
    if (!(await this.store.remove(id))) {
      throw notFound('Запись плана не найдена')
    }
  }
}
