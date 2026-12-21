import { isProductUnit, type ProductUnit } from '../meal-plan/meal-plan.ts'
import {
  emptyMacros,
  hasAnyMacro,
  type NutritionBasis,
  type NutritionMacros,
  type NutritionSource,
} from './product-nutrition.ts'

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
  defaultUnit?: ProductUnit
  kcal?: number | null
  protein?: number | null
  fat?: number | null
  carbs?: number | null
}

export type ProductListPage = {
  items: Product[]
  total: number
  page: number
  pageSize: number
}

export type ProductListScope = 'catalog' | 'own' | 'all'

export type ProductListParams = {
  q?: string
  scope?: ProductListScope
  page?: number
  pageSize?: number
}

export function productNameError(name: string): string {
  return name.trim() === '' ? 'Введите название' : ''
}

export function productUnitError(unit: string): string {
  return isProductUnit(unit) ? '' : 'Укажите единицу: г, мл или шт'
}

export function toProductDraft(
  name: string,
  defaultUnit: ProductUnit,
  macros: NutritionMacros = emptyMacros(),
): ProductDraft {
  return {
    name: name.trim(),
    brand: null,
    defaultUnit,
    typicalPieceGrams: null,
    kcal: macros.kcal,
    protein: macros.protein,
    fat: macros.fat,
    carbs: macros.carbs,
    nutritionBasis: 'per100g',
    nutritionBasisGrams: null,
  }
}

export function toProductPatch(
  saved: Product,
  name: string,
  defaultUnit: ProductUnit,
  macros: NutritionMacros,
): ProductPatch | null {
  const patch: ProductPatch = {}
  const nextName = name.trim()
  if (nextName !== saved.name) patch.name = nextName
  if (defaultUnit !== saved.defaultUnit) patch.defaultUnit = defaultUnit
  if (
    macros.kcal !== saved.kcal ||
    macros.protein !== saved.protein ||
    macros.fat !== saved.fat ||
    macros.carbs !== saved.carbs
  ) {
    patch.kcal = macros.kcal
    patch.protein = macros.protein
    patch.fat = macros.fat
    patch.carbs = macros.carbs
  }
  if (
    Object.keys(patch).length === 0 &&
    saved.nutritionSource === null &&
    !hasAnyMacro(saved) &&
    !hasAnyMacro(macros)
  ) {
    return { kcal: null, protein: null, fat: null, carbs: null }
  }
  return Object.keys(patch).length === 0 ? null : patch
}
