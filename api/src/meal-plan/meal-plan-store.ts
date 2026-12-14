import type { MealPlanEntry, MealPlanEntryDraft } from './meal-plan'

export const MEAL_PLAN_STORE = Symbol('MEAL_PLAN_STORE')

export type MealPlanStore = {
  listByRange(from: string, to: string): Promise<MealPlanEntry[]>
  findById(id: string): Promise<MealPlanEntry | null>
  insert(draft: MealPlanEntryDraft, id: string): Promise<MealPlanEntry>
  remove(id: string): Promise<boolean>
  recipeExists(recipeId: string): Promise<boolean>
}
