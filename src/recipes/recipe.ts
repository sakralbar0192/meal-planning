import type { NutritionSource } from '../products/product-nutrition.ts'

export type Ingredient = {
  id: string
  name: string
  amount: string
  category?: string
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

export function deleteConfirmText(title: string): string {
  return `«${title}» будет удалена без возможности восстановления.`
}

export function macrosFromIngredient(ingredient: Ingredient): {
  kcal: number | null
  protein: number | null
  fat: number | null
  carbs: number | null
} {
  return {
    kcal: ingredient.kcal ?? null,
    protein: ingredient.protein ?? null,
    fat: ingredient.fat ?? null,
    carbs: ingredient.carbs ?? null,
  }
}
