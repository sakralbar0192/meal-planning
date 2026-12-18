import type { ProductUnit } from '../meal-plan/meal-plan'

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

export type ProductPatch = {
  name?: string
  brand?: string | null
  defaultUnit?: ProductUnit
  typicalPieceGrams?: number | null
}

export function copyProduct(product: Product): Product {
  return { ...product }
}

export function createProduct(draft: ProductDraft, id: string): Product {
  return {
    id,
    name: draft.name,
    brand: draft.brand,
    owner: 'user',
    defaultUnit: draft.defaultUnit,
    typicalPieceGrams: draft.typicalPieceGrams,
  }
}
