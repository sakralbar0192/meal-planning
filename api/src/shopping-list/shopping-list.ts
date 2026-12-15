import type { MealSlot } from '../meal-plan/meal-plan'

export type ShoppingListItemKind = 'aggregated'

export type ShoppingListItem = {
  id: string
  kind: ShoppingListItemKind
  name: string
  amount: string
  category: string
  checked: boolean
}

export type ShoppingList = {
  from: string
  to: string
  fromSlot: MealSlot
  toSlot: MealSlot
  items: ShoppingListItem[]
}

export type ShoppingListPeriod = {
  from: string
  to: string
  fromSlot: MealSlot
  toSlot: MealSlot
}

export type ShoppingListCheckDraft = {
  checked: boolean
}
