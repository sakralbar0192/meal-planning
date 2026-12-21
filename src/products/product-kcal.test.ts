import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { productQuantityKcal } from './product-kcal.ts'

const bread = {
  kcal: 100,
  nutritionBasis: 'per100g' as const,
  nutritionBasisGrams: null,
  typicalPieceGrams: null,
}

describe('productQuantityKcal', () => {
  it('scales per100g products by planned grams', () => {
    assert.equal(productQuantityKcal(bread, 200, 'г'), 200)
  })

  it('converts pieces through typicalPieceGrams', () => {
    assert.equal(productQuantityKcal({ ...bread, typicalPieceGrams: 50 }, 2, 'шт'), 100)
  })

  it('scales perServing products by basis grams', () => {
    assert.equal(
      productQuantityKcal(
        {
          kcal: 80,
          nutritionBasis: 'perServing',
          nutritionBasisGrams: 40,
          typicalPieceGrams: 40,
        },
        2,
        'шт',
      ),
      160,
    )
  })

  it('returns null when kcal or grams are unknown', () => {
    assert.equal(productQuantityKcal({ ...bread, kcal: null }, 200, 'г'), null)
    assert.equal(productQuantityKcal(bread, 1, 'шт'), null)
  })
})
