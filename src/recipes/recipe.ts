export type Ingredient = {
  id: string
  name: string
  amount: string
  category?: string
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

export function deleteConfirmText(title: string): string {
  return `«${title}» будет удалена без возможности восстановления.`
}
