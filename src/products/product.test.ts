import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { productNameError, productUnitError, toProductDraft } from './product.ts'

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
    })
  })
})
