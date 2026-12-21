import type {
  MealPlanEntry,
  MealPlanEntryDraft,
  MealPlanEntryPatch,
  MealPlanMoveDraft,
} from './meal-plan'

export const MEAL_PLAN_STORE = Symbol('MEAL_PLAN_STORE')

export type MealPlanStore = {
  listByRange(from: string, to: string): Promise<MealPlanEntry[]>
  findById(id: string): Promise<MealPlanEntry | null>
  insert(draft: MealPlanEntryDraft, id: string): Promise<MealPlanEntry>
  move(id: string, draft: MealPlanMoveDraft): Promise<MealPlanEntry | null>
  updateEntry(id: string, patch: MealPlanEntryPatch): Promise<MealPlanEntry | null>
  remove(id: string): Promise<boolean>
  recipeExists(recipeId: string): Promise<boolean>
  productExists(productId: string): Promise<boolean>
  recipeServings(recipeId: string): Promise<number | null>
  familyMembersExist(ids: string[]): Promise<boolean>
}
