import { isMealSlot, MEAL_SLOT_LABELS, MEAL_SLOTS, type MealSlot } from '../meal-plan/meal-plan.ts'
import { INGREDIENT_CATEGORIES, normalizeIngredientCategory } from './ingredient-categories.ts'

export type ShoppingListItemKind = 'aggregated'

export type ShoppingListItem = {
  id: string
  kind: ShoppingListItemKind
  name: string
  amount: string
  category: string
  checked: boolean
}

export type ShoppingListSection = {
  category: string
  items: readonly ShoppingListItem[]
}

export type ShoppingList = {
  from: string
  to: string
  fromSlot: MealSlot
  toSlot: MealSlot
  items: readonly ShoppingListItem[]
}

export type ShoppingListPeriod = {
  from: string
  to: string
  fromSlot: MealSlot
  toSlot: MealSlot
}

export type ShoppingPeriodEndpoint = 'from' | 'to'

export type ShoppingListView = 'list' | 'pick-from' | 'pick-to'

export const DEFAULT_FROM_SLOT: MealSlot = 'breakfast'
export const DEFAULT_TO_SLOT: MealSlot = 'late'

export function formatPeriodLabel(from: string, to: string): string {
  const fromDate = parseLooseDate(from)
  const toDate = parseLooseDate(to)
  if (!fromDate || !toDate) return `${from} – ${to}`
  const fromText = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(
    fromDate,
  )
  const toText = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(toDate)
  return `${fromText} – ${toText}`
}

export function formatEndpointLabel(isoDate: string): string {
  const date = parseLooseDate(isoDate)
  if (!date) return isoDate
  return new Intl.DateTimeFormat('ru-RU', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(date)
}

export function slotLabel(slot: MealSlot): string {
  return MEAL_SLOT_LABELS[slot]
}

export function isEmptyShoppingList(items: readonly ShoppingListItem[]): boolean {
  return items.length === 0
}

export function groupShoppingItemsByCategory(
  items: readonly ShoppingListItem[],
): ShoppingListSection[] {
  const buckets = new Map<string, ShoppingListItem[]>()
  for (const item of items) {
    const category = normalizeIngredientCategory(item.category)
    const list = buckets.get(category) ?? []
    list.push(item)
    buckets.set(category, list)
  }

  const sections: ShoppingListSection[] = []
  for (const category of INGREDIENT_CATEGORIES) {
    const list = buckets.get(category)
    if (!list || list.length === 0) continue
    sections.push({ category, items: list })
  }
  return sections
}

export function comparePeriodPoint(
  leftDate: string,
  leftSlot: MealSlot,
  rightDate: string,
  rightSlot: MealSlot,
): number {
  if (leftDate < rightDate) return -1
  if (leftDate > rightDate) return 1
  return MEAL_SLOTS.indexOf(leftSlot) - MEAL_SLOTS.indexOf(rightSlot)
}

export function clampPeriod(
  from: string,
  to: string,
  fromSlot: MealSlot,
  toSlot: MealSlot,
): ShoppingListPeriod {
  if (comparePeriodPoint(from, fromSlot, to, toSlot) <= 0) {
    return { from, to, fromSlot, toSlot }
  }
  return { from, to: from, fromSlot, toSlot: fromSlot }
}

export function isStartDateDisabled(isoDate: string, todayIso: string): boolean {
  return isoDate < todayIso
}

export function isEndDateDisabled(isoDate: string, fromIso: string): boolean {
  return isoDate < fromIso
}

export function isEndSlotDisabled(
  isoDate: string,
  slot: MealSlot,
  fromIso: string,
  fromSlot: MealSlot,
): boolean {
  return comparePeriodPoint(isoDate, slot, fromIso, fromSlot) < 0
}

export function parseSlotQuery(value: string | null | undefined, fallback: MealSlot): MealSlot {
  if (typeof value === 'string' && isMealSlot(value)) return value
  return fallback
}

function parseLooseDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null
  }
  return date
}
