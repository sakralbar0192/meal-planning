import { DEFAULT_INGREDIENT_CATEGORY } from '../ingredient-ai/ingredient-categories'
import { hasAnyMacro, manualSourceIfMacros, type NutritionSource } from '../nutrition/nutrition'

export type Ingredient = {
  id: string
  name: string
  amount: string
  category: string
  nameOriginal?: string | null
  aiRunId?: string | null
  kcal?: number | null
  protein?: number | null
  fat?: number | null
  carbs?: number | null
  nutritionSource?: NutritionSource | null
  amountGrams?: number | null
}

export type Step = {
  id: string
  text: string
}

export type Recipe = {
  id: string
  title: string
  minutes: number
  servings: number
  description: string
  ingredients: readonly Ingredient[]
  steps: readonly Step[]
}

export type RecipeDraft = {
  title: string
  description: string
  servings: number
  minutes: number
  ingredients: readonly Ingredient[]
  steps: readonly Step[]
}

export function copyRecipe(recipe: Recipe): Recipe {
  return {
    ...recipe,
    ingredients: recipe.ingredients.map((ingredient) => ({ ...ingredient })),
    steps: recipe.steps.map((step) => ({ ...step })),
  }
}

export function createRecipe(draft: RecipeDraft, id: string): Recipe {
  return {
    id,
    title: draft.title,
    description: draft.description,
    servings: draft.servings,
    minutes: draft.minutes,
    ingredients: draft.ingredients.map((ingredient) => normalizeIngredient(ingredient)),
    steps: draft.steps.map((step) => ({ ...step })),
  }
}

export function updateRecipeFromDraft(recipe: Recipe, draft: RecipeDraft): Recipe {
  return createRecipe(draft, recipe.id)
}

export function normalizeIngredient(ingredient: Ingredient): Ingredient {
  const macros = {
    kcal: ingredient.kcal ?? null,
    protein: ingredient.protein ?? null,
    fat: ingredient.fat ?? null,
    carbs: ingredient.carbs ?? null,
  }
  const macrosProvided =
    ingredient.kcal !== undefined ||
    ingredient.protein !== undefined ||
    ingredient.fat !== undefined ||
    ingredient.carbs !== undefined

  return {
    ...ingredient,
    category: ingredient.category || DEFAULT_INGREDIENT_CATEGORY,
    ...macros,
    nutritionSource: resolveNutritionSource(ingredient.nutritionSource, macros, macrosProvided),
    amountGrams: ingredient.amountGrams ?? null,
  }
}

function resolveNutritionSource(
  source: Ingredient['nutritionSource'],
  macros: { kcal: number | null; protein: number | null; fat: number | null; carbs: number | null },
  macrosProvided: boolean,
): Ingredient['nutritionSource'] {
  if ((source === 'reference_ru' || source === 'ai') && hasAnyMacro(macros)) {
    return source
  }
  if (macrosProvided) {
    return manualSourceIfMacros(macros)
  }
  return source ?? (hasAnyMacro(macros) ? 'manual' : null)
}
