import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  aggregateIngredients,
  aggregatedItemId,
  formatQuantityAmount,
  parseAmount,
  sourceKeyFromAggregatedId,
} from './recipe-amount'

describe('parseAmount', () => {
  it('parses quantity with unit and comma decimals', () => {
    assert.deepEqual(parseAmount('1,5 кг'), { kind: 'quantity', value: 1.5, unit: 'кг' })
  })

  it('treats empty and by-taste as by-taste', () => {
    assert.deepEqual(parseAmount(''), { kind: 'by-taste' })
    assert.deepEqual(parseAmount('  по вкусу  '), { kind: 'by-taste' })
  })

  it('keeps non-numeric amounts as raw', () => {
    assert.deepEqual(parseAmount('щепотка'), { kind: 'raw', text: 'щепотка' })
    assert.deepEqual(parseAmount('1-2 шт'), { kind: 'raw', text: '1-2 шт' })
  })
})

describe('formatQuantityAmount', () => {
  it('formats integers and trims trailing zeros', () => {
    assert.equal(formatQuantityAmount(2, 'шт'), '2 шт')
    assert.equal(formatQuantityAmount(1.5, 'л'), '1.5 л')
    assert.equal(formatQuantityAmount(1.25, ''), '1.25')
  })
})

describe('aggregatedItemId', () => {
  it('round-trips source keys', () => {
    const sourceKey = 'мука|qty:г'
    assert.equal(aggregatedItemId(sourceKey), 'agg:мука|qty:г')
    assert.equal(sourceKeyFromAggregatedId('agg:мука|qty:г'), sourceKey)
    assert.equal(sourceKeyFromAggregatedId('manual-1'), null)
  })
})

describe('aggregateIngredients', () => {
  it('sums matching quantity and unit', () => {
    assert.deepEqual(
      aggregateIngredients([
        { name: 'Молоко', amount: '200 мл' },
        { name: ' молоко ', amount: '300 мл' },
      ]),
      [
        {
          sourceKey: 'молоко|qty:мл',
          name: 'Молоко',
          amount: '500 мл',
          category: 'Прочее',
        },
      ],
    )
  })

  it('does not merge different units or raw amounts', () => {
    const result = aggregateIngredients([
      { name: 'Мука', amount: '100 г' },
      { name: 'Мука', amount: '1 ст. л.' },
      { name: 'Соль', amount: 'щепотка' },
      { name: 'Соль', amount: 'по вкусу' },
    ])
    assert.equal(result.length, 4)
    assert.deepEqual(result.map((row) => row.amount).sort(), [
      '1 ст. л.',
      '100 г',
      'по вкусу',
      'щепотка',
    ])
  })

  it('skips blank names and sorts by display name', () => {
    const result = aggregateIngredients([
      { name: 'Яйца', amount: '2 шт' },
      { name: '  ', amount: '1 шт' },
      { name: 'Базилик', amount: 'по вкусу' },
    ])
    assert.deepEqual(
      result.map((row) => row.name),
      ['Базилик', 'Яйца'],
    )
  })
})
