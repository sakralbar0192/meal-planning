export type Ingredient = {
  id: string
  name: string
  amount: string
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
}

export function findRecipe(recipes: readonly Recipe[], id: string): Recipe | undefined {
  return recipes.find((recipe) => recipe.id === id)
}

export function removeRecipe(recipes: readonly Recipe[], id: string): Recipe[] {
  return recipes.filter((recipe) => recipe.id !== id)
}

export function createRecipe(draft: RecipeDraft, id: string): Recipe {
  return {
    id,
    title: draft.title.trim(),
    description: draft.description.trim(),
    servings: draft.servings,
    minutes: draft.minutes,
    ingredients: [],
    steps: [],
  }
}

export function updateRecipeMeta(recipe: Recipe, draft: RecipeDraft): Recipe {
  return {
    ...recipe,
    title: draft.title.trim(),
    description: draft.description.trim(),
    servings: draft.servings,
    minutes: draft.minutes,
  }
}

export function deleteConfirmText(title: string): string {
  return `«${title}» будет удалена без возможности восстановления.`
}
