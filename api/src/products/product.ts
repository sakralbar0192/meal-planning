import type { ProductUnit } from '../meal-plan/meal-plan'
import type { NutritionBasis, NutritionSource } from '../nutrition/nutrition'

export type ProductOwner = 'system' | 'user'

export type Product = {
  id: string
  name: string
  brand: string | null
  owner: ProductOwner
  defaultUnit: ProductUnit
  typicalPieceGrams: number | null
  kcal: number | null
  protein: number | null
  fat: number | null
  carbs: number | null
  nutritionBasis: NutritionBasis | null
  nutritionBasisGrams: number | null
  nutritionSource: NutritionSource | null
}

export type ProductDraft = {
  name: string
  brand: string | null
  defaultUnit: ProductUnit
  typicalPieceGrams: number | null
  kcal: number | null
  protein: number | null
  fat: number | null
  carbs: number | null
  nutritionBasis: NutritionBasis
  nutritionBasisGrams: number | null
}

export type ProductPatch = {
  name?: string
  brand?: string | null
  defaultUnit?: ProductUnit
  typicalPieceGrams?: number | null
  kcal?: number | null
  protein?: number | null
  fat?: number | null
  carbs?: number | null
  nutritionBasis?: NutritionBasis
  nutritionBasisGrams?: number | null
  nutritionSource?: NutritionSource | null
}

export function copyProduct(product: Product): Product {
  return { ...product }
}

export function createProduct(draft: ProductDraft, id: string): Product {
  const macros = {
    kcal: draft.kcal,
    protein: draft.protein,
    fat: draft.fat,
    carbs: draft.carbs,
  }
  return {
    id,
    name: draft.name,
    brand: draft.brand,
    owner: 'user',
    defaultUnit: draft.defaultUnit,
    typicalPieceGrams: draft.typicalPieceGrams,
    ...macros,
    nutritionBasis: draft.nutritionBasis,
    nutritionBasisGrams: draft.nutritionBasisGrams,
    nutritionSource:
      macros.kcal !== null ||
      macros.protein !== null ||
      macros.fat !== null ||
      macros.carbs !== null
        ? 'manual'
        : null,
  }
}

export function applyProductPatch(product: Product, patch: ProductPatch): Product {
  const next: Product = {
    ...product,
    ...patch,
  }
  if (
    patch.kcal !== undefined ||
    patch.protein !== undefined ||
    patch.fat !== undefined ||
    patch.carbs !== undefined
  ) {
    next.nutritionSource =
      next.kcal !== null || next.protein !== null || next.fat !== null || next.carbs !== null
        ? 'manual'
        : null
  }
  if (next.nutritionBasis === 'per100g') {
    next.nutritionBasisGrams = null
  }
  return next
}
