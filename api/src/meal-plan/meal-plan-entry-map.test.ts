import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildInsertColumns, mapEntryRow, type MealPlanEntryRow } from './meal-plan-entry-map'

describe('buildInsertColumns', () => {
  it('maps recipe draft to kind=recipe role=main', () => {
    assert.deepEqual(
      buildInsertColumns({ date: '2026-12-20', slot: 'lunch', recipeId: 'recipe-1' }),
      {
        kind: 'recipe',
        role: 'main',
        recipeId: 'recipe-1',
        productId: null,
        quantity: null,
        unit: null,
      },
    )
  })

  it('maps product draft with explicit role', () => {
    assert.deepEqual(
      buildInsertColumns({
        date: '2026-12-20',
        slot: 'lunch',
        kind: 'product',
        productId: 'product-1',
        quantity: 2,
        unit: 'шт',
        role: 'side',
      }),
      {
        kind: 'product',
        role: 'side',
        recipeId: null,
        productId: 'product-1',
        quantity: 2,
        unit: 'шт',
      },
    )
  })

  it('keeps explicit product role=main', () => {
    const columns = buildInsertColumns({
      date: '2026-12-20',
      slot: 'lunch',
      kind: 'product',
      productId: 'product-1',
      quantity: 1,
      role: 'main',
    })
    assert.equal(columns.role, 'main')
  })

  it('rejects product draft without role', () => {
    assert.throws(
      () =>
        buildInsertColumns({
          date: '2026-12-20',
          slot: 'lunch',
          kind: 'product',
          productId: 'product-1',
          quantity: 1,
        }),
      (error: unknown) =>
        error instanceof Error && error.message === 'Укажите роль продукта: main или side',
    )
  })

  it('rejects non-positive product quantity', () => {
    for (const quantity of [0, -1, Number.NaN]) {
      assert.throws(
        () =>
          buildInsertColumns({
            date: '2026-12-20',
            slot: 'lunch',
            kind: 'product',
            productId: 'product-1',
            quantity,
            role: 'main',
          }),
        (error: unknown) =>
          error instanceof Error &&
          error.message === 'Количество продукта должно быть положительным числом',
      )
    }
  })
})

describe('mapEntryRow', () => {
  it('maps recipe row after backfill shape', () => {
    const row: MealPlanEntryRow = {
      id: 'entry-1',
      date: '2026-12-20',
      slot: 'lunch',
      position: 0,
      kind: 'recipe',
      role: 'main',
      recipe_id: 'recipe-1',
      recipe_title: 'Борщ',
      recipe_minutes: 60,
      product_id: null,
      product_name: null,
      product_default_unit: null,
      quantity: null,
      unit: null,
    }
    assert.deepEqual(mapEntryRow(row), {
      id: 'entry-1',
      date: '2026-12-20',
      slot: 'lunch',
      position: 0,
      kind: 'recipe',
      role: 'main',
      recipe: { id: 'recipe-1', title: 'Борщ', minutes: 60 },
    })
  })

  it('maps product row with numeric quantity string from pg', () => {
    const row: MealPlanEntryRow = {
      id: 'entry-2',
      date: '2026-12-20',
      slot: 'lunch',
      position: 1,
      kind: 'product',
      role: 'side',
      recipe_id: null,
      recipe_title: null,
      recipe_minutes: null,
      product_id: 'product-1',
      product_name: 'Хлеб',
      product_default_unit: 'шт',
      quantity: '2',
      unit: 'шт',
    }
    assert.deepEqual(mapEntryRow(row), {
      id: 'entry-2',
      date: '2026-12-20',
      slot: 'lunch',
      position: 1,
      kind: 'product',
      role: 'side',
      product: { id: 'product-1', name: 'Хлеб', defaultUnit: 'шт' },
      quantity: 2,
      unit: 'шт',
    })
  })
})
