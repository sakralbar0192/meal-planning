import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { gramsFromPieceCount, parseAmountToGrams, parsePieceCount } from './amount-grams'

describe('parseAmountToGrams', () => {
  it('converts grams, kilograms and millilitres', () => {
    assert.equal(parseAmountToGrams('200 г'), 200)
    assert.equal(parseAmountToGrams('2 кг'), 2000)
    assert.equal(parseAmountToGrams('1,5 кг'), 1500)
    assert.equal(parseAmountToGrams('50 мл'), 50)
  })

  it('returns null for pieces, by-taste and raw amounts', () => {
    assert.equal(parseAmountToGrams('2 шт'), null)
    assert.equal(parseAmountToGrams('по вкусу'), null)
    assert.equal(parseAmountToGrams('щепотка'), null)
    assert.equal(parseAmountToGrams(''), null)
  })
})

describe('parsePieceCount', () => {
  it('reads a positive piece count', () => {
    assert.equal(parsePieceCount('2 шт'), 2)
    assert.equal(parsePieceCount('1,5 шт'), 1.5)
  })

  it('returns null when the unit is not pieces', () => {
    assert.equal(parsePieceCount('200 г'), null)
    assert.equal(parsePieceCount('по вкусу'), null)
  })
})

describe('gramsFromPieceCount', () => {
  it('multiplies count by typical piece grams', () => {
    assert.equal(gramsFromPieceCount(2, 50), 100)
  })
})
