import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ApiError } from '../common/api-error'
import {
  parseNutritionBasis,
  parseNutritionBasisGrams,
  parseOptionalAmountGrams,
  parseOptionalMacro,
} from './nutrition-parse'
import { manualSourceIfMacros } from './nutrition'

describe('nutrition parse', () => {
  it('parses macros and treats empty as null', () => {
    assert.equal(parseOptionalMacro(undefined, 'Калории'), null)
    assert.equal(parseOptionalMacro('12.5', 'Калории'), 12.5)
    assert.equal(parseOptionalMacro(0, 'Калории'), 0)
  })

  it('rejects negative macros', () => {
    assert.throws(
      () => parseOptionalMacro(-0.1, 'Белки'),
      (error: unknown) =>
        error instanceof ApiError && error.message === 'Белки должно быть числом не меньше нуля',
    )
  })

  it('requires positive amountGrams', () => {
    assert.equal(parseOptionalAmountGrams(180), 180)
    assert.throws(
      () => parseOptionalAmountGrams(0),
      (error: unknown) =>
        error instanceof ApiError &&
        error.message === 'Масса в граммах должна быть положительным числом',
    )
  })

  it('defaults basis to per100g and requires grams for perServing', () => {
    assert.equal(parseNutritionBasis(undefined), 'per100g')
    assert.equal(parseNutritionBasisGrams('per100g', undefined), null)
    assert.equal(parseNutritionBasisGrams('perServing', 50), 50)
    assert.throws(
      () => parseNutritionBasisGrams('perServing', null),
      (error: unknown) =>
        error instanceof ApiError && error.message === 'Для базы perServing укажите граммы эталона',
    )
  })

  it('sets manual source only when any macro is present', () => {
    assert.equal(manualSourceIfMacros({ kcal: null, protein: null, fat: null, carbs: null }), null)
    assert.equal(
      manualSourceIfMacros({ kcal: 10, protein: null, fat: null, carbs: null }),
      'manual',
    )
  })
})
