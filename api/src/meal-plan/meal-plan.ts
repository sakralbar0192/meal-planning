export const MEAL_SLOTS = ['breakfast', 'snack', 'lunch', 'afternoon', 'dinner', 'late'] as const

export type MealSlot = (typeof MEAL_SLOTS)[number]

export type MealPlanRecipeSnapshot = {
  id: string
  title: string
  minutes: number
}

export type MealPlanEntry = {
  id: string
  date: string
  slot: MealSlot
  position: number
  recipe: MealPlanRecipeSnapshot
}

export type MealPlanEntryDraft = {
  date: string
  slot: MealSlot
  recipeId: string
}

export type MealPlanMoveDraft = {
  date: string
  slot: MealSlot
  position?: number
}

export function isMealSlot(value: string): value is MealSlot {
  return (MEAL_SLOTS as readonly string[]).includes(value)
}
