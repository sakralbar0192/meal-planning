import { badRequest } from '../common/api-error'
import { isMealSlot, MEAL_SLOTS, type MealSlot } from '../meal-plan/meal-plan'
import { parseDateParam } from '../meal-plan/meal-plan-validation'
import type { ShoppingListCheckDraft, ShoppingListPeriod } from './shopping-list'

export function parseShoppingPeriodQuery(raw: {
  from?: string
  to?: string
  fromSlot?: string
  toSlot?: string
}): ShoppingListPeriod {
  const from = parseDateParam(raw.from, 'начало периода')
  const to = parseDateParam(raw.to, 'конец периода')
  const fromSlot = parseSlotParam(raw.fromSlot, 'начальный слот')
  const toSlot = parseSlotParam(raw.toSlot, 'конечный слот')
  if (comparePeriodPoint(from, fromSlot, to, toSlot) > 0) {
    throw badRequest('Начало периода не может быть позже конца')
  }
  return { from, to, fromSlot, toSlot }
}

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

export function comparePeriodPoint(
  leftDate: string,
  leftSlot: MealSlot,
  rightDate: string,
  rightSlot: MealSlot,
): number {
  const left = normalizePeriodDate(leftDate)
  const right = normalizePeriodDate(rightDate)
  if (left < right) return -1
  if (left > right) return 1
  return slotIndex(leftSlot) - slotIndex(rightSlot)
}

export function isEntryInShoppingPeriod(
  date: string,
  slot: MealSlot,
  period: ShoppingListPeriod,
): boolean {
  return (
    comparePeriodPoint(date, slot, period.from, period.fromSlot) >= 0 &&
    comparePeriodPoint(date, slot, period.to, period.toSlot) <= 0
  )
}

/** pg DATE / JS Date must not leak into string compares — they skip the day axis. */
export function normalizePeriodDate(value: string | Date): string {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return ''
    const year = value.getUTCFullYear()
    const month = String(value.getUTCMonth() + 1).padStart(2, '0')
    const day = String(value.getUTCDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }
  const trimmed = value.trim()
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed)
  return match?.[1] ?? trimmed
}

function parseSlotParam(value: unknown, label: string): MealSlot {
  if (typeof value !== 'string' || value.trim() === '') {
    throw badRequest(`Укажите ${label}`)
  }
  const slot = value.trim()
  if (!isMealSlot(slot)) {
    throw badRequest(`Неизвестный ${label}`)
  }
  return slot
}

function slotIndex(slot: MealSlot): number {
  return MEAL_SLOTS.indexOf(slot)
}
