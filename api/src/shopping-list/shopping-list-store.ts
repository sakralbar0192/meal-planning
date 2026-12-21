import type { ShoppingListPeriod } from './shopping-list'

export type ShoppingListOverlay = {
  sourceKey: string
  checked: boolean
}

export type PlanIngredientRow = {
  name: string
  amount: string
  category: string
  date: string
  slot: string
}

export const SHOPPING_LIST_STORE = Symbol('SHOPPING_LIST_STORE')

export interface ShoppingListStore {
  listPlanIngredients(period: ShoppingListPeriod): Promise<PlanIngredientRow[]>
  listOverlays(period: ShoppingListPeriod): Promise<ShoppingListOverlay[]>
  upsertOverlay(
    period: ShoppingListPeriod,
    sourceKey: string,
    checked: boolean,
  ): Promise<ShoppingListOverlay>
  findOverlay(period: ShoppingListPeriod, sourceKey: string): Promise<ShoppingListOverlay | null>
}
