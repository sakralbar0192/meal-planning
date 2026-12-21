import { emptyMacros, type NutritionMacros } from './nutrition'

export type NutritionCalcIngredient = {
  amountGrams: number | null
  kcal: number | null
  protein: number | null
  fat: number | null
  carbs: number | null
}

export type RecipeNutrition = {
  dish: NutritionMacros
  portion: NutritionMacros
  complete: boolean
}

const MACRO_KEYS = ['kcal', 'protein', 'fat', 'carbs'] as const

export function scalePer100g(per100g: number, amountGrams: number): number {
  return (per100g * amountGrams) / 100
}

export function calcRecipeNutrition(
  ingredients: readonly NutritionCalcIngredient[],
  servings: number,
): RecipeNutrition {
  if (!Number.isInteger(servings) || servings < 1) {
    throw new Error('servings должен быть целым числом не меньше 1')
  }

  const dish = emptyMacros()
  let complete = ingredients.length > 0

  for (const ingredient of ingredients) {
    if (!isPositiveGrams(ingredient.amountGrams) || !hasAllMacros(ingredient)) {
      complete = false
    }
    if (!isPositiveGrams(ingredient.amountGrams)) {
      continue
    }
    for (const key of MACRO_KEYS) {
      const per100g = ingredient[key]
      if (per100g === null) {
        complete = false
        continue
      }
      dish[key] = (dish[key] ?? 0) + scalePer100g(per100g, ingredient.amountGrams)
    }
  }

  return {
    dish: nullIfUnknown(dish, ingredients),
    portion: divideMacros(nullIfUnknown(dish, ingredients), servings),
    complete,
  }
}

function hasAllMacros(ingredient: NutritionCalcIngredient): boolean {
  return MACRO_KEYS.every((key) => ingredient[key] !== null)
}

function isPositiveGrams(value: number | null): value is number {
  return value !== null && Number.isFinite(value) && value > 0
}

function nullIfUnknown(
  dish: NutritionMacros,
  ingredients: readonly NutritionCalcIngredient[],
): NutritionMacros {
  const result = emptyMacros()
  for (const key of MACRO_KEYS) {
    const known = ingredients.some(
      (ingredient) => isPositiveGrams(ingredient.amountGrams) && ingredient[key] !== null,
    )
    result[key] = known ? dish[key] : null
  }
  return result
}

function divideMacros(macros: NutritionMacros, servings: number): NutritionMacros {
  return {
    kcal: macros.kcal === null ? null : macros.kcal / servings,
    protein: macros.protein === null ? null : macros.protein / servings,
    fat: macros.fat === null ? null : macros.fat / servings,
    carbs: macros.carbs === null ? null : macros.carbs / servings,
  }
}
