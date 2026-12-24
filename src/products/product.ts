import { isProductUnit, type ProductUnit } from '../meal-plan/meal-plan.ts'

export type ProductOwner = 'system' | 'user'

export type Product = {
  id: string
  name: string
  brand: string | null
  owner: ProductOwner
  defaultUnit: ProductUnit
  typicalPieceGrams: number | null
}

export type ProductDraft = {
  name: string
  brand: string | null
  defaultUnit: ProductUnit
  typicalPieceGrams: number | null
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

export function toProductDraft(name: string, defaultUnit: ProductUnit): ProductDraft {
  return {
    name: name.trim(),
    brand: null,
    defaultUnit,
    typicalPieceGrams: null,
  }
}
