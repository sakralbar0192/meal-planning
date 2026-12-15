import { DEFAULT_INGREDIENT_CATEGORY } from '../ingredient-ai/ingredient-categories'

export type Ingredient = {
  id: string
  name: string
  amount: string
  category: string
  nameOriginal?: string | null
  aiRunId?: string | null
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
    ingredients: draft.ingredients.map((ingredient) => ({
      ...ingredient,
      category: ingredient.category || DEFAULT_INGREDIENT_CATEGORY,
    })),
    steps: draft.steps.map((step) => ({ ...step })),
  }
}

export function updateRecipeFromDraft(recipe: Recipe, draft: RecipeDraft): Recipe {
  return createRecipe(draft, recipe.id)
}
