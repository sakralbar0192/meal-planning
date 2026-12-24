export const MEAL_SLOTS = ['breakfast', 'snack', 'lunch', 'afternoon', 'dinner', 'late'] as const

export type MealSlot = (typeof MEAL_SLOTS)[number]

export const PRODUCT_UNITS = ['г', 'мл', 'шт'] as const

export type ProductUnit = (typeof PRODUCT_UNITS)[number]

export type MealPlanEntryKind = 'recipe' | 'product'

export type MealPlanEntryRole = 'main' | 'side'

export type MealPlanRecipeSnapshot = {
  id: string
  title: string
  minutes: number
}

export type MealPlanProductSnapshot = {
  id: string
  name: string
  defaultUnit: ProductUnit
}

type MealPlanEntryBase = {
  id: string
  date: string
  slot: MealSlot
  position: number
  role: MealPlanEntryRole
}

export type MealPlanRecipeEntry = MealPlanEntryBase & {
  kind: 'recipe'
  role: 'main'
  recipe: MealPlanRecipeSnapshot
}

export type MealPlanProductEntry = MealPlanEntryBase & {
  kind: 'product'
  product: MealPlanProductSnapshot
  quantity: number
  unit?: ProductUnit
}

export type MealPlanEntry = MealPlanRecipeEntry | MealPlanProductEntry

export type MealPlanRecipeEntryDraft = {
  date: string
  slot: MealSlot
  recipeId: string
  kind?: 'recipe'
}

export type MealPlanProductEntryDraft = {
  date: string
  slot: MealSlot
  kind: 'product'
  productId: string
  quantity: number
  unit?: ProductUnit
  role?: MealPlanEntryRole
}

export type MealPlanEntryDraft = MealPlanRecipeEntryDraft | MealPlanProductEntryDraft

export type MealPlanMoveDraft = {
  date: string
  slot: MealSlot
  position?: number
}

export type MealPlanEntryPatch = {
  role?: MealPlanEntryRole
  quantity?: number
}

export function isMealSlot(value: string): value is MealSlot {
  return (MEAL_SLOTS as readonly string[]).includes(value)
}

export function isProductUnit(value: string): value is ProductUnit {
  return (PRODUCT_UNITS as readonly string[]).includes(value)
}

export function isMealPlanEntryRole(value: string): value is MealPlanEntryRole {
  return value === 'main' || value === 'side'
}

export function isProductEntryDraft(draft: MealPlanEntryDraft): draft is MealPlanProductEntryDraft {
  return draft.kind === 'product'
}

/** Авто-роль product: side если в слоте уже есть main, иначе main; явный role перекрывает. */
export function resolveProductRole(
  explicit: MealPlanEntryRole | undefined,
  slotHasMain: boolean,
): MealPlanEntryRole {
  if (explicit !== undefined) {
    return explicit
  }
  return slotHasMain ? 'side' : 'main'
}

/** Draft к insert: role всегда задан после авто-правил слота. */
export function withResolvedProductRole(
  draft: MealPlanProductEntryDraft,
  slotHasMain: boolean,
): MealPlanProductEntryDraft & { role: MealPlanEntryRole } {
  return {
    ...draft,
    role: resolveProductRole(draft.role, slotHasMain),
  }
}
