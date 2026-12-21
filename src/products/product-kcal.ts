import type { ProductUnit } from '../meal-plan/meal-plan.ts'
import type { Product } from './product.ts'

export function productQuantityGrams(
  product: Pick<Product, 'typicalPieceGrams'>,
  quantity: number,
  unit: ProductUnit,
): number | null {
  if (!Number.isFinite(quantity) || quantity <= 0) return null
  if (unit === 'г' || unit === 'мл') return quantity
  if (unit !== 'шт') return null
  const piece = product.typicalPieceGrams
  if (piece === null || !Number.isFinite(piece) || piece <= 0) return null
  const grams = quantity * piece
  return Number.isFinite(grams) && grams > 0 ? grams : null
}

export function productQuantityKcal(
  product: Pick<Product, 'kcal' | 'nutritionBasis' | 'nutritionBasisGrams' | 'typicalPieceGrams'>,
  quantity: number,
  unit: ProductUnit,
): number | null {
  if (product.kcal === null || !Number.isFinite(product.kcal) || product.kcal < 0) return null
  const grams = productQuantityGrams(product, quantity, unit)
  if (grams === null) return null
  const basis = product.nutritionBasis ?? 'per100g'
  if (basis === 'perServing') {
    const basisGrams = product.nutritionBasisGrams
    if (basisGrams === null || !Number.isFinite(basisGrams) || basisGrams <= 0) return null
    return (product.kcal * grams) / basisGrams
  }
  return (product.kcal * grams) / 100
}
