import type { ShoppingList } from './shopping-list'

export type ShoppingListOverlay = {
  sourceKey: string
  checked: boolean
}

export type PlanIngredientRow = {
  name: string
  amount: string
}

export const SHOPPING_LIST_STORE = Symbol('SHOPPING_LIST_STORE')

export interface ShoppingListStore {
  listPlanIngredients(from: string, to: string): Promise<PlanIngredientRow[]>
  listOverlays(from: string, to: string): Promise<ShoppingListOverlay[]>
  upsertOverlay(
    from: string,
    to: string,
    sourceKey: string,
    checked: boolean,
  ): Promise<ShoppingListOverlay>
  findOverlay(from: string, to: string, sourceKey: string): Promise<ShoppingListOverlay | null>
}

export type { ShoppingList }
