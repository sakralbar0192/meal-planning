import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { calcRecipeNutrition, scalePer100g } from './nutrition-calc'

describe('scalePer100g', () => {
  it('scales a per-100g value by canonical grams', () => {
    assert.equal(scalePer100g(250, 40), 100)
  })
})

describe('calcRecipeNutrition', () => {
  it('sums a known fixture into dish and portion', () => {
    const result = calcRecipeNutrition(
      [
        { amountGrams: 200, kcal: 100, protein: 10, fat: 2, carbs: 20 },
        { amountGrams: 50, kcal: 400, protein: 8, fat: 20, carbs: 40 },
      ],
      4,
    )
    assert.equal(result.complete, true)
    assert.deepEqual(result.dish, { kcal: 400, protein: 24, fat: 14, carbs: 60 })
    assert.deepEqual(result.portion, { kcal: 100, protein: 6, fat: 3.5, carbs: 15 })
  })

  it('skips incomplete ingredients and marks the result incomplete', () => {
    const result = calcRecipeNutrition(
      [
        { amountGrams: 200, kcal: 100, protein: 10, fat: 2, carbs: 20 },
        { amountGrams: null, kcal: 400, protein: 8, fat: 20, carbs: 40 },
        { amountGrams: 50, kcal: null, protein: 8, fat: 20, carbs: 40 },
      ],
      2,
    )
    assert.equal(result.complete, false)
    assert.deepEqual(result.dish, { kcal: 200, protein: 24, fat: 14, carbs: 60 })
    assert.deepEqual(result.portion, { kcal: 100, protein: 12, fat: 7, carbs: 30 })
  })

  it('returns null macros when nothing can be summed', () => {
    const result = calcRecipeNutrition(
      [{ amountGrams: null, kcal: 100, protein: 1, fat: 1, carbs: 1 }],
      2,
    )
    assert.equal(result.complete, false)
    assert.deepEqual(result.dish, { kcal: null, protein: null, fat: null, carbs: null })
    assert.deepEqual(result.portion, { kcal: null, protein: null, fat: null, carbs: null })
  })

  it('rejects servings below 1', () => {
    assert.throws(
      () => calcRecipeNutrition([], 0),
      (error: unknown) => error instanceof Error && error.message.includes('servings'),
    )
  })
})
