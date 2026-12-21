import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ApiError } from '../common/api-error'
import { parseProductDraft, parseProductPatch } from './product-validation'

function validDraft(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Хлеб',
    defaultUnit: 'шт',
    ...overrides,
  }
}

describe('parseProductDraft', () => {
  it('accepts a valid draft and trims fields', () => {
    const draft = parseProductDraft(
      validDraft({
        name: '  Хлеб  ',
        brand: '  Бородинский  ',
        defaultUnit: 'шт',
        typicalPieceGrams: '35.5',
      }),
    )
    assert.deepEqual(draft, {
      name: 'Хлеб',
      brand: 'Бородинский',
      defaultUnit: 'шт',
      typicalPieceGrams: 35.5,
      kcal: null,
      protein: null,
      fat: null,
      carbs: null,
      nutritionBasis: 'per100g',
      nutritionBasisGrams: null,
    })
  })

  it('treats missing brand and typicalPieceGrams as null', () => {
    const draft = parseProductDraft(validDraft({ defaultUnit: 'г' }))
    assert.equal(draft.brand, null)
    assert.equal(draft.typicalPieceGrams, null)
    assert.equal(draft.kcal, null)
    assert.equal(draft.nutritionBasis, 'per100g')
  })

  it('accepts manual macros and perServing basis grams', () => {
    const draft = parseProductDraft(
      validDraft({
        kcal: 120,
        protein: '3.5',
        fat: 1,
        carbs: 20,
        nutritionBasis: 'perServing',
        nutritionBasisGrams: 35,
      }),
    )
    assert.equal(draft.kcal, 120)
    assert.equal(draft.protein, 3.5)
    assert.equal(draft.nutritionBasis, 'perServing')
    assert.equal(draft.nutritionBasisGrams, 35)
  })

  it('rejects negative kcal', () => {
    assert.throws(
      () => parseProductDraft(validDraft({ kcal: -1 })),
      (error: unknown) =>
        error instanceof ApiError &&
        error.code === 'VALIDATION_ERROR' &&
        error.message === 'Калории должно быть числом не меньше нуля',
    )
  })

  it('rejects perServing without basis grams', () => {
    assert.throws(
      () => parseProductDraft(validDraft({ nutritionBasis: 'perServing' })),
      (error: unknown) =>
        error instanceof ApiError &&
        error.code === 'VALIDATION_ERROR' &&
        error.message === 'Для базы perServing укажите граммы эталона',
    )
  })

  it('rejects empty name', () => {
    assert.throws(
      () => parseProductDraft(validDraft({ name: '  ' })),
      (error: unknown) =>
        error instanceof ApiError &&
        error.code === 'VALIDATION_ERROR' &&
        error.message === 'Введите название',
    )
  })

  it('rejects invalid defaultUnit', () => {
    assert.throws(
      () => parseProductDraft(validDraft({ defaultUnit: 'кг' })),
      (error: unknown) =>
        error instanceof ApiError &&
        error.code === 'VALIDATION_ERROR' &&
        error.message === 'Укажите единицу: г, мл или шт',
    )
  })

  it('rejects non-positive typicalPieceGrams', () => {
    assert.throws(
      () => parseProductDraft(validDraft({ typicalPieceGrams: 0 })),
      (error: unknown) =>
        error instanceof ApiError &&
        error.code === 'VALIDATION_ERROR' &&
        error.message === 'Вес штуки должен быть положительным числом',
    )
  })
})

describe('parseProductPatch', () => {
  it('accepts a partial patch', () => {
    assert.deepEqual(parseProductPatch({ name: '  Молоко  ' }), { name: 'Молоко' })
  })

  it('allows clearing brand with null', () => {
    assert.deepEqual(parseProductPatch({ brand: null }), { brand: null })
  })

  it('rejects empty body', () => {
    assert.throws(
      () => parseProductPatch({}),
      (error: unknown) =>
        error instanceof ApiError &&
        error.code === 'VALIDATION_ERROR' &&
        error.message === 'Укажите хотя бы одно поле для обновления',
    )
  })

  it('rejects invalid defaultUnit in patch', () => {
    assert.throws(
      () => parseProductPatch({ defaultUnit: 'л' }),
      (error: unknown) =>
        error instanceof ApiError &&
        error.code === 'VALIDATION_ERROR' &&
        error.message === 'Укажите единицу: г, мл или шт',
    )
  })

  it('accepts a nutrition patch including null clear', () => {
    assert.deepEqual(parseProductPatch({ kcal: 90, protein: null }), {
      kcal: 90,
      protein: null,
    })
  })
})
