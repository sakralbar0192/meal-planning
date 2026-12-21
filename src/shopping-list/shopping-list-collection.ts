import { reactive } from 'vue'
import { type MealSlot, weekRange } from '../meal-plan/meal-plan.ts'
import { deadlineTodayIso } from '../meal-plan/slot-deadline.ts'
import {
  clampPeriod,
  DEFAULT_FROM_SLOT,
  DEFAULT_TO_SLOT,
  parseSlotQuery,
  type ShoppingListItem,
  type ShoppingListView,
} from './shopping-list.ts'
import { getShoppingList, patchShoppingListItem } from './shopping-list-api.ts'

type ShoppingListState = {
  from: string
  to: string
  fromSlot: MealSlot
  toSlot: MealSlot
  view: ShoppingListView
  pickerAnchor: string
  pickerDate: string
  pickerSlot: MealSlot
  items: ShoppingListItem[]
  loading: boolean
  mutatingIds: Set<string>
  error: string
}

const initialRange = weekRange(new Date())

export const shoppingListState = reactive<ShoppingListState>({
  from: initialRange.from,
  to: initialRange.to,
  fromSlot: DEFAULT_FROM_SLOT,
  toSlot: DEFAULT_TO_SLOT,
  view: 'list',
  pickerAnchor: initialRange.from,
  pickerDate: initialRange.from,
  pickerSlot: DEFAULT_FROM_SLOT,
  items: [],
  loading: false,
  mutatingIds: new Set(),
  error: '',
})

let loadSequence = 0

export function setShoppingPeriod(
  from: string,
  to: string,
  fromSlot: MealSlot = shoppingListState.fromSlot,
  toSlot: MealSlot = shoppingListState.toSlot,
): void {
  const next = clampPeriod(from, to, fromSlot, toSlot)
  const changed =
    next.from !== shoppingListState.from ||
    next.to !== shoppingListState.to ||
    next.fromSlot !== shoppingListState.fromSlot ||
    next.toSlot !== shoppingListState.toSlot
  shoppingListState.from = next.from
  shoppingListState.to = next.to
  shoppingListState.fromSlot = next.fromSlot
  shoppingListState.toSlot = next.toSlot
  if (changed) {
    shoppingListState.items.splice(0, shoppingListState.items.length)
    shoppingListState.error = ''
  }
}

export function setShoppingView(view: ShoppingListView): void {
  shoppingListState.view = view
  if (view === 'pick-from') {
    shoppingListState.pickerAnchor = shoppingListState.from
    shoppingListState.pickerDate = shoppingListState.from
    shoppingListState.pickerSlot = shoppingListState.fromSlot
  } else if (view === 'pick-to') {
    shoppingListState.pickerAnchor = shoppingListState.to
    shoppingListState.pickerDate = shoppingListState.to
    shoppingListState.pickerSlot = shoppingListState.toSlot
  }
}

export function setPickerAnchor(isoDate: string): void {
  shoppingListState.pickerAnchor = isoDate
}

export function setPickerDate(isoDate: string): void {
  shoppingListState.pickerDate = isoDate
  shoppingListState.pickerAnchor = isoDate
}

export function setPickerSlot(slot: MealSlot): void {
  shoppingListState.pickerSlot = slot
}

export function applyPeriodFromQuery(
  from?: string | null,
  to?: string | null,
  fromSlot?: string | null,
  toSlot?: string | null,
): void {
  const nextFrom = typeof from === 'string' && from !== '' ? from : shoppingListState.from
  const nextTo = typeof to === 'string' && to !== '' ? to : shoppingListState.to
  const nextFromSlot = parseSlotQuery(fromSlot, shoppingListState.fromSlot)
  const nextToSlot = parseSlotQuery(toSlot, shoppingListState.toSlot)
  setShoppingPeriod(nextFrom, nextTo, nextFromSlot, nextToSlot)
}

export function commitPickerSelection(): void {
  if (shoppingListState.view === 'pick-from') {
    setShoppingPeriod(
      shoppingListState.pickerDate,
      shoppingListState.to,
      shoppingListState.pickerSlot,
      shoppingListState.toSlot,
    )
  } else if (shoppingListState.view === 'pick-to') {
    setShoppingPeriod(
      shoppingListState.from,
      shoppingListState.pickerDate,
      shoppingListState.fromSlot,
      shoppingListState.pickerSlot,
    )
  }
  shoppingListState.view = 'list'
}

export async function loadShoppingList(): Promise<void> {
  const sequence = ++loadSequence
  const { from, to, fromSlot, toSlot } = shoppingListState
  shoppingListState.loading = true
  shoppingListState.error = ''
  try {
    const list = await getShoppingList(from, to, fromSlot, toSlot)
    if (sequence !== loadSequence) return
    shoppingListState.from = list.from
    shoppingListState.to = list.to
    shoppingListState.fromSlot = list.fromSlot
    shoppingListState.toSlot = list.toSlot
    shoppingListState.items.splice(0, shoppingListState.items.length, ...list.items)
  } catch (error) {
    if (sequence !== loadSequence) return
    shoppingListState.error = errorMessage(error)
    throw error
  } finally {
    if (sequence === loadSequence) shoppingListState.loading = false
  }
}

export async function toggleShoppingItem(id: string, checked: boolean): Promise<void> {
  if (shoppingListState.loading || shoppingListState.mutatingIds.has(id)) return
  shoppingListState.mutatingIds.add(id)
  shoppingListState.error = ''
  const index = shoppingListState.items.findIndex((item) => item.id === id)
  const previous = index === -1 ? null : { ...shoppingListState.items[index]! }
  if (index !== -1) {
    shoppingListState.items[index] = { ...shoppingListState.items[index]!, checked }
  }
  try {
    const updated = await patchShoppingListItem(
      id,
      shoppingListState.from,
      shoppingListState.to,
      shoppingListState.fromSlot,
      shoppingListState.toSlot,
      checked,
    )
    const nextIndex = shoppingListState.items.findIndex((item) => item.id === id)
    if (nextIndex !== -1) shoppingListState.items[nextIndex] = updated
  } catch (error) {
    if (previous && index !== -1) {
      const revertIndex = shoppingListState.items.findIndex((item) => item.id === id)
      if (revertIndex !== -1) shoppingListState.items[revertIndex] = previous
    }
    shoppingListState.error = errorMessage(error)
    throw error
  } finally {
    shoppingListState.mutatingIds.delete(id)
  }
}

export function todayIso(now = new Date()): string {
  return deadlineTodayIso(now)
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim() !== '') return error.message
  return 'Не удалось загрузить список покупок'
}
