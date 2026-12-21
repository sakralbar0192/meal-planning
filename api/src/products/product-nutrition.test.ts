import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { applyProductPatch, createProduct, type Product } from './product'

const base: Product = {
  id: 'p1',
  name: 'Хлеб',
  brand: null,
  owner: 'user',
  defaultUnit: 'шт',
  typicalPieceGrams: 35,
  kcal: null,
  protein: null,
  fat: null,
  carbs: null,
  nutritionBasis: 'per100g',
  nutritionBasisGrams: null,
  nutritionSource: null,
}

describe('product nutrition source', () => {
  it('marks create as manual when macros are present', () => {
    const product = createProduct(
      {
        name: 'Хлеб',
        brand: null,
        defaultUnit: 'шт',
        typicalPieceGrams: 35,
        kcal: 250,
        protein: 8,
        fat: 3,
        carbs: 48,
        nutritionBasis: 'per100g',
        nutritionBasisGrams: null,
      },
      'p1',
    )
    assert.equal(product.nutritionSource, 'manual')
    assert.equal(product.kcal, 250)
  })

  it('sets manual on macro patch and clears source when macros become empty', () => {
    const patched = applyProductPatch(base, { kcal: 100, protein: 10, fat: 2, carbs: 12 })
    assert.equal(patched.nutritionSource, 'manual')
    const cleared = applyProductPatch(patched, {
      kcal: null,
      protein: null,
      fat: null,
      carbs: null,
    })
    assert.equal(cleared.nutritionSource, null)
    assert.equal(cleared.kcal, null)
  })
})
