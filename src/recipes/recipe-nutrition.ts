import {
  hasAnyMacro,
  type NutritionMacros,
  type NutritionSource,
  type SourceBadgeKind,
} from '../products/product-nutrition.ts'
import { macrosFromIngredient, type Ingredient } from './recipe.ts'
import { servingsLabel } from './recipe-list.ts'

export const GRAMS_HINT_BODY =
  'Можно оставить «шт» в количестве. Для КБЖУ нужна каноническая масса — примите среднее или поправьте.'

export const RECIPE_NUTRITION_PARTIAL_NOTE =
  'Часть ингредиентов ещё без КБЖУ — сумма появится после дозаполнения.'

export type RecipeNutritionTotals = {
  dish: NutritionMacros
  portion: NutritionMacros
  complete: boolean
}

export type RecipeNutritionView = {
  complete: boolean
  badge: SourceBadgeKind | null
  dishKcal: string
  dishMacros: string
  portionKcal: string
  portionMacros: string
  note: string
}

const MACRO_KEYS = ['kcal', 'protein', 'fat', 'carbs'] as const

export function parseAmountGramsInput(raw: string): number | null | undefined {
  const trimmed = raw.trim().replace(',', '.')
  if (trimmed === '') return null
  if (!/^\d+(\.\d+)?$/.test(trimmed)) return undefined
  const value = Number(trimmed)
  if (!Number.isFinite(value) || value <= 0) return undefined
  return value
}

export function formatAmountGrams(value: number | null | undefined): string {
  return value === null || value === undefined ? '' : String(value)
}

export function gramsHintTitle(amount: string, grams: number): string {
  return `${amount.trim()} → ≈ ${formatNutritionNumber(grams)} г`
}

export function calcRecipeNutrition(
  ingredients: readonly Ingredient[],
  servings: number,
): RecipeNutritionTotals {
  if (!Number.isInteger(servings) || servings < 1) {
    throw new Error('servings должен быть целым числом не меньше 1')
  }

  const dish = emptyMacros()
  let complete = ingredients.length > 0

  for (const ingredient of ingredients) {
    const macros = macrosFromIngredient(ingredient)
    if (!isPositiveGrams(ingredient.amountGrams) || !hasAllMacros(macros)) {
      complete = false
    }
    if (!isPositiveGrams(ingredient.amountGrams)) continue
    for (const key of MACRO_KEYS) {
      const per100g = macros[key]
      if (per100g === null) {
        complete = false
        continue
      }
      dish[key] = (dish[key] ?? 0) + scalePer100g(per100g, ingredient.amountGrams)
    }
  }

  const known = nullIfUnknown(dish, ingredients)
  return {
    dish: known,
    portion: divideMacros(known, servings),
    complete,
  }
}

export function recipeNutritionBadge(ingredients: readonly Ingredient[]): SourceBadgeKind | null {
  let hasManual = false
  let hasReference = false
  for (const ingredient of ingredients) {
    if (ingredient.nutritionSource === 'ai') return 'ai'
    if (ingredient.nutritionSource === 'manual') hasManual = true
    if (ingredient.nutritionSource === 'reference_ru') hasReference = true
  }
  if (hasManual) return 'manual'
  if (hasReference) return 'reference'
  return null
}

export function recipeNutritionView(
  ingredients: readonly Ingredient[],
  servings: number,
): RecipeNutritionView {
  const totals = calcRecipeNutrition(ingredients, servings)
  if (!totals.complete) {
    return {
      complete: false,
      badge: recipeNutritionBadge(ingredients),
      dishKcal: '— ккал',
      dishMacros: 'Б — · Ж — · У —',
      portionKcal: '— ккал',
      portionMacros: 'Б — · Ж — · У —',
      note: RECIPE_NUTRITION_PARTIAL_NOTE,
    }
  }
  return {
    complete: true,
    badge: recipeNutritionBadge(ingredients),
    dishKcal: `${formatNutritionNumber(totals.dish.kcal ?? 0)} ккал`,
    dishMacros: formatMacroLine(totals.dish),
    portionKcal: `${formatNutritionNumber(totals.portion.kcal ?? 0)} ккал`,
    portionMacros: formatMacroLine(totals.portion),
    note: `Сумма сырых ингредиентов / ${servingsLabel(servings)}.`,
  }
}

export function ingredientBadgeSource(options: {
  dirty: boolean
  macros: NutritionMacros
  savedSource: NutritionSource | null
}): SourceBadgeKind | null {
  if (options.dirty) return hasAnyMacro(options.macros) ? 'manual' : null
  if (options.savedSource === 'reference_ru') return 'reference'
  if (options.savedSource === 'ai') return 'ai'
  if (options.savedSource === 'manual' || hasAnyMacro(options.macros)) return 'manual'
  return null
}

function formatMacroLine(macros: NutritionMacros): string {
  return `Б ${formatMacroValue(macros.protein)} · Ж ${formatMacroValue(macros.fat)} · У ${formatMacroValue(macros.carbs)}`
}

function formatMacroValue(value: number | null): string {
  return value === null ? '—' : formatNutritionNumber(value)
}

export function formatNutritionNumber(value: number): string {
  const rounded = Math.round(value * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
}

function emptyMacros(): NutritionMacros {
  return { kcal: null, protein: null, fat: null, carbs: null }
}

function scalePer100g(per100g: number, amountGrams: number): number {
  return (per100g * amountGrams) / 100
}

function hasAllMacros(macros: NutritionMacros): boolean {
  return MACRO_KEYS.every((key) => macros[key] !== null)
}

function isPositiveGrams(value: number | null | undefined): value is number {
  return value !== null && value !== undefined && Number.isFinite(value) && value > 0
}

function nullIfUnknown(dish: NutritionMacros, ingredients: readonly Ingredient[]): NutritionMacros {
  const result = emptyMacros()
  for (const key of MACRO_KEYS) {
    const known = ingredients.some((ingredient) => {
      const macros = macrosFromIngredient(ingredient)
      return isPositiveGrams(ingredient.amountGrams) && macros[key] !== null
    })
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
