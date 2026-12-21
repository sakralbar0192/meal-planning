import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  productNameError,
  productUnitError,
  toProductDraft,
  toProductPatch,
  type Product,
} from './product.ts'
import {
  badgeSource,
  macroInputsFromMacros,
  nutritionStatusLabel,
  nutritionView,
  parseMacroInputs,
} from './product-nutrition.ts'

const savedProduct: Product = {
  id: 'p1',
  name: 'Хлеб белый',
  brand: null,
  owner: 'user',
  defaultUnit: 'г',
  typicalPieceGrams: null,
  kcal: 265,
  protein: 7.5,
  fat: 3.2,
  carbs: 49,
  nutritionBasis: 'per100g',
  nutritionBasisGrams: null,
  nutritionSource: 'reference_ru',
}

describe('product form helpers', () => {
  it('requires a non-empty name', () => {
    assert.equal(productNameError(''), 'Введите название')
    assert.equal(productNameError('  '), 'Введите название')
    assert.equal(productNameError('Хлеб'), '')
  })

  it('accepts only known units', () => {
    assert.equal(productUnitError('г'), '')
    assert.equal(productUnitError('мл'), '')
    assert.equal(productUnitError('шт'), '')
    assert.equal(productUnitError('кг'), 'Укажите единицу: г, мл или шт')
  })

  it('builds a create draft without brand or piece weight', () => {
    assert.deepEqual(toProductDraft('  Хлеб белый  ', 'г'), {
      name: 'Хлеб белый',
      brand: null,
      defaultUnit: 'г',
      typicalPieceGrams: null,
      kcal: null,
      protein: null,
      fat: null,
      carbs: null,
      nutritionBasis: 'per100g',
      nutritionBasisGrams: null,
    })
  })

  it('patches only changed macros so a reference source can stay', () => {
    assert.equal(toProductPatch(savedProduct, 'Хлеб белый', 'г', savedProduct), null)
    assert.deepEqual(
      toProductPatch(
        {
          ...savedProduct,
          kcal: null,
          protein: null,
          fat: null,
          carbs: null,
          nutritionSource: null,
        },
        'Хлеб белый',
        'г',
        { kcal: null, protein: null, fat: null, carbs: null },
      ),
      { kcal: null, protein: null, fat: null, carbs: null },
    )
    assert.deepEqual(toProductPatch(savedProduct, 'Батон', 'г', savedProduct), { name: 'Батон' })
    assert.deepEqual(
      toProductPatch(savedProduct, 'Хлеб белый', 'г', {
        kcal: 200,
        protein: 7.5,
        fat: 3.2,
        carbs: 49,
      }),
      { kcal: 200, protein: 7.5, fat: 3.2, carbs: 49 },
    )
  })
})

describe('product nutrition display', () => {
  it('parses empty, decimal, and invalid macro fields', () => {
    assert.deepEqual(parseMacroInputs({ kcal: '', protein: '—', fat: '3,2', carbs: '49' }), {
      kcal: null,
      protein: null,
      fat: 3.2,
      carbs: 49,
    })
    assert.equal(parseMacroInputs({ kcal: 'abc', protein: '', fat: '', carbs: '' }), null)
    assert.equal(
      nutritionView({
        inputs: { kcal: 'abc', protein: '11', fat: '9', carbs: '4' },
        saved: { kcal: 160, protein: 11, fat: 9, carbs: 4 },
        savedSource: 'ai',
      }),
      'manual',
    )
  })

  it('shows empty, manual, reference, AI, and failed states', () => {
    const empty = { kcal: '', protein: '', fat: '', carbs: '' }
    assert.equal(nutritionView({ inputs: empty, saved: null, savedSource: null }), 'empty')
    assert.equal(nutritionStatusLabel('empty'), 'дополним сами')
    assert.equal(badgeSource('empty'), null)

    const typed = { kcal: '265', protein: '7.5', fat: '3.2', carbs: '49' }
    assert.equal(nutritionView({ inputs: typed, saved: null, savedSource: null }), 'manual')
    assert.equal(badgeSource('manual'), 'manual')

    const referenceInputs = macroInputsFromMacros(savedProduct)
    assert.equal(
      nutritionView({
        inputs: referenceInputs,
        saved: savedProduct,
        savedSource: 'reference_ru',
      }),
      'reference',
    )
    assert.equal(
      nutritionView({
        inputs: { ...referenceInputs, kcal: '200' },
        saved: savedProduct,
        savedSource: 'reference_ru',
      }),
      'manual',
    )
    assert.equal(
      nutritionView({
        inputs: referenceInputs,
        saved: savedProduct,
        savedSource: 'ai',
      }),
      'ai',
    )
    assert.equal(badgeSource('ai'), 'ai')

    assert.equal(
      nutritionView({
        inputs: empty,
        saved: { kcal: null, protein: null, fat: null, carbs: null },
        savedSource: null,
      }),
      'failed',
    )
    assert.equal(nutritionStatusLabel('failed'), 'не удалось')
    assert.equal(badgeSource('failed'), null)
  })
})
