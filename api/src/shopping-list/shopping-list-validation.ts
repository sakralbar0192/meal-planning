import { badRequest } from '../common/api-error'
import { parseRangeQuery } from '../meal-plan/meal-plan-validation'
import type { ShoppingListCheckDraft } from './shopping-list'

export { parseRangeQuery }

export function parseCheckDraft(body: unknown): ShoppingListCheckDraft {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Тело запроса должно быть объектом')
  }
  const record = body as Record<string, unknown>
  if (typeof record.checked !== 'boolean') {
    throw badRequest('Укажите checked как boolean')
  }
  return { checked: record.checked }
}

export function parseItemId(id: string): string {
  const trimmed = id.trim()
  if (trimmed === '') {
    throw badRequest('Укажите идентификатор позиции')
  }
  return trimmed
}
