import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { partitionIngredientsForEnrichment } from './ingredient-partition'
import type { Ingredient } from './recipe'

const existing: Ingredient[] = [
  {
    id: 'i1',
    name: 'Молоко',
    amount: '200 мл',
    category: 'Молочное',
    nameOriginal: 'молоко',
    aiRunId: 'run-1',
  },
  {
    id: 'i2',
    name: 'Мука',
    amount: '100 г',
    category: 'Бакалея',
    nameOriginal: 'мука',
    aiRunId: 'run-1',
  },
]

describe('partitionIngredientsForEnrichment', () => {
  it('keeps unchanged id+name and takes amount from draft', () => {
    const slots = partitionIngredientsForEnrichment(existing, [
      { id: 'i1', name: ' молоко ', amount: '500 мл' },
      { id: 'i2', name: 'Мука', amount: '100 г' },
    ])
    assert.equal(slots.length, 2)
    assert.equal(slots[0]!.kind, 'kept')
    if (slots[0]!.kind === 'kept') {
      assert.equal(slots[0].ingredient.name, 'Молоко')
      assert.equal(slots[0].ingredient.amount, '500 мл')
      assert.equal(slots[0].ingredient.category, 'Молочное')
      assert.equal(slots[0].ingredient.aiRunId, 'run-1')
    }
    assert.equal(slots[1]!.kind, 'kept')
  })

  it('keeps previous macros when draft omits nutrition and updates when provided', () => {
    const withMacros: Ingredient[] = [
      {
        ...existing[0]!,
        kcal: 60,
        protein: 3,
        fat: 3,
        carbs: 4,
        nutritionSource: 'manual',
        amountGrams: 200,
      },
    ]
    const omitted = partitionIngredientsForEnrichment(withMacros, [
      { id: 'i1', name: 'Молоко', amount: '250 мл' },
    ])
    assert.equal(omitted[0]!.kind, 'kept')
    if (omitted[0]!.kind === 'kept') {
      assert.equal(omitted[0].ingredient.kcal, 60)
      assert.equal(omitted[0].ingredient.amountGrams, 200)
      assert.equal(omitted[0].ingredient.nutritionSource, 'manual')
    }

    const referenced: Ingredient[] = [
      {
        ...existing[0]!,
        kcal: 52,
        protein: 2.8,
        fat: 2.5,
        carbs: 4.7,
        nutritionSource: 'reference_ru',
      },
    ]
    const keptReference = partitionIngredientsForEnrichment(referenced, [
      { id: 'i1', name: 'Молоко', amount: '250 мл' },
    ])
    assert.equal(keptReference[0]!.kind, 'kept')
    if (keptReference[0]!.kind === 'kept') {
      assert.equal(keptReference[0].ingredient.nutritionSource, 'reference_ru')
      assert.equal(keptReference[0].ingredient.kcal, 52)
    }

    const updated = partitionIngredientsForEnrichment(withMacros, [
      {
        id: 'i1',
        name: 'Молоко',
        amount: '250 мл',
        kcal: 42,
        protein: 3,
        fat: 1,
        carbs: 5,
        amountGrams: 250,
      },
    ])
    assert.equal(updated[0]!.kind, 'kept')
    if (updated[0]!.kind === 'kept') {
      assert.equal(updated[0].ingredient.kcal, 42)
      assert.equal(updated[0].ingredient.amountGrams, 250)
      assert.equal(updated[0].ingredient.nutritionSource, 'manual')
    }
  })

  it('marks renamed and new ingredients for enrichment', () => {
    const slots = partitionIngredientsForEnrichment(existing, [
      { id: 'i1', name: 'Сливки', amount: '200 мл' },
      { id: 'i3', name: 'Яйца', amount: '2 шт' },
    ])
    assert.deepEqual(
      slots.map((slot) => slot.kind),
      ['enrich', 'enrich'],
    )
    assert.equal(slots[0]!.kind, 'enrich')
    if (slots[0]!.kind === 'enrich') {
      assert.equal(slots[0].draft.name, 'Сливки')
    }
  })

  it('enriches everything when existing is empty', () => {
    const slots = partitionIngredientsForEnrichment(
      [],
      [{ id: 'n1', name: 'Соль', amount: 'по вкусу' }],
    )
    assert.equal(slots.length, 1)
    assert.equal(slots[0]!.kind, 'enrich')
  })
})
