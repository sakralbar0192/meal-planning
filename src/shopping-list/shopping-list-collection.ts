import { reactive } from 'vue'
import { formatIsoDate, weekRange } from '../meal-plan/meal-plan.ts'
import { clampPeriod, type ShoppingListItem, type ShoppingListView } from './shopping-list.ts'
import { getShoppingList, patchShoppingListItem } from './shopping-list-api.ts'

type ShoppingListState = {
  from: string
  to: string
  view: ShoppingListView
  pickerAnchor: string
  items: ShoppingListItem[]
  loading: boolean
  mutating: boolean
  error: string
}

const initialRange = weekRange(new Date())

export const shoppingListState = reactive<ShoppingListState>({
  from: initialRange.from,
  to: initialRange.to,
  view: 'list',
  pickerAnchor: initialRange.from,
  items: [],
  loading: false,
  mutating: false,
  error: '',
})

let loadSequence = 0

export function setShoppingPeriod(from: string, to: string): void {
  const next = clampPeriod(from, to)
  const changed = next.from !== shoppingListState.from || next.to !== shoppingListState.to
  shoppingListState.from = next.from
  shoppingListState.to = next.to
  if (changed) {
    shoppingListState.items.splice(0, shoppingListState.items.length)
    shoppingListState.error = ''
  }
}

export function setShoppingView(view: ShoppingListView): void {
  shoppingListState.view = view
  if (view === 'pick-from') {
    shoppingListState.pickerAnchor = shoppingListState.from
  } else if (view === 'pick-to') {
    shoppingListState.pickerAnchor = shoppingListState.to
  }
}

export function setPickerAnchor(isoDate: string): void {
  shoppingListState.pickerAnchor = isoDate
}

export function applyPeriodFromQuery(from?: string | null, to?: string | null): void {
  const nextFrom = typeof from === 'string' && from !== '' ? from : shoppingListState.from
  const nextTo = typeof to === 'string' && to !== '' ? to : shoppingListState.to
  setShoppingPeriod(nextFrom, nextTo)
}

export async function loadShoppingList(): Promise<void> {
  const sequence = ++loadSequence
  const { from, to } = shoppingListState
  shoppingListState.loading = true
  shoppingListState.error = ''
  try {
    const list = await getShoppingList(from, to)
    if (sequence !== loadSequence) return
    shoppingListState.from = list.from
    shoppingListState.to = list.to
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
  if (shoppingListState.loading) return
  shoppingListState.mutating = true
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
    shoppingListState.mutating = false
  }
}

export function todayIso(): string {
  return formatIsoDate(new Date())
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim() !== '') return error.message
  return 'Не удалось загрузить список покупок'
}
