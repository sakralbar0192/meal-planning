import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ApiError } from '../common/api-error'
import {
  isPastCalendarDate,
  parseMealPlanDraft,
  parseMealPlanEntryPatch,
  parseRangeQuery,
} from './meal-plan-validation'

describe('parseRangeQuery', () => {
  it('accepts an inclusive range', () => {
    assert.deepEqual(parseRangeQuery({ from: '2026-03-01', to: '2026-03-07' }), {
      from: '2026-03-01',
      to: '2026-03-07',
    })
  })

  it('rejects when from is after to', () => {
    assert.throws(
      () => parseRangeQuery({ from: '2026-03-10', to: '2026-03-01' }),
      (error: unknown) =>
        error instanceof ApiError && error.message === 'Начало периода не может быть позже конца',
    )
  })

  it('rejects an impossible calendar date', () => {
    assert.throws(
      () => parseRangeQuery({ from: '2026-02-30', to: '2026-03-01' }),
      (error: unknown) =>
        error instanceof ApiError && error.message === 'Некорректная дата начало периода',
    )
  })
})

describe('parseMealPlanDraft', () => {
  const today = new Date(2026, 2, 11)

  it('accepts a recipe draft without kind and trims fields', () => {
    assert.deepEqual(
      parseMealPlanDraft(
        {
          date: ' 2026-03-15 ',
          slot: ' lunch ',
          recipeId: ' recipe-1 ',
        },
        today,
      ),
      {
        date: '2026-03-15',
        slot: 'lunch',
        recipeId: 'recipe-1',
      },
    )
  })

  it('accepts an explicit recipe kind', () => {
    assert.deepEqual(
      parseMealPlanDraft(
        {
          date: '2026-03-15',
          slot: 'lunch',
          kind: 'recipe',
          recipeId: 'recipe-1',
        },
        today,
      ),
      {
        date: '2026-03-15',
        slot: 'lunch',
        kind: 'recipe',
        recipeId: 'recipe-1',
      },
    )
  })

  it('accepts a product draft with optional unit and role', () => {
    assert.deepEqual(
      parseMealPlanDraft(
        {
          date: '2026-03-15',
          slot: 'lunch',
          kind: 'product',
          productId: ' product-1 ',
          quantity: 2,
          unit: 'шт',
          role: 'main',
        },
        today,
      ),
      {
        date: '2026-03-15',
        slot: 'lunch',
        kind: 'product',
        productId: 'product-1',
        quantity: 2,
        unit: 'шт',
        role: 'main',
      },
    )
  })

  it('accepts a product draft without role or unit', () => {
    assert.deepEqual(
      parseMealPlanDraft(
        {
          date: '2026-03-15',
          slot: 'dinner',
          kind: 'product',
          productId: 'product-2',
          quantity: 100,
        },
        today,
      ),
      {
        date: '2026-03-15',
        slot: 'dinner',
        kind: 'product',
        productId: 'product-2',
        quantity: 100,
      },
    )
  })

  it('rejects an unknown slot', () => {
    assert.throws(
      () =>
        parseMealPlanDraft(
          {
            date: '2026-03-15',
            slot: 'brunch',
            recipeId: 'recipe-1',
          },
          today,
        ),
      (error: unknown) => error instanceof ApiError && error.message === 'Неизвестный приём пищи',
    )
  })

  it('rejects an empty recipe id', () => {
    assert.throws(
      () =>
        parseMealPlanDraft(
          {
            date: '2026-03-15',
            slot: 'lunch',
            recipeId: '   ',
          },
          today,
        ),
      (error: unknown) => error instanceof ApiError && error.message === 'Укажите рецепт',
    )
  })

  it('rejects productId without kind product', () => {
    assert.throws(
      () =>
        parseMealPlanDraft(
          {
            date: '2026-03-15',
            slot: 'lunch',
            productId: 'product-1',
            quantity: 1,
          },
          today,
        ),
      (error: unknown) =>
        error instanceof ApiError && error.message === 'Для продукта укажите kind: product',
    )
  })

  it('rejects recipe draft with productId', () => {
    assert.throws(
      () =>
        parseMealPlanDraft(
          {
            date: '2026-03-15',
            slot: 'lunch',
            recipeId: 'recipe-1',
            productId: 'product-1',
          },
          today,
        ),
      (error: unknown) =>
        error instanceof ApiError && error.message === 'Для рецепта не указывайте productId',
    )
  })

  it('rejects recipe draft with role', () => {
    assert.throws(
      () =>
        parseMealPlanDraft(
          {
            date: '2026-03-15',
            slot: 'lunch',
            recipeId: 'recipe-1',
            role: 'main',
          },
          today,
        ),
      (error: unknown) =>
        error instanceof ApiError && error.message === 'Роль задаётся только для продукта',
    )
  })

  it('rejects recipe draft with quantity', () => {
    assert.throws(
      () =>
        parseMealPlanDraft(
          {
            date: '2026-03-15',
            slot: 'lunch',
            recipeId: 'recipe-1',
            quantity: 1,
          },
          today,
        ),
      (error: unknown) =>
        error instanceof ApiError && error.message === 'Количество задаётся только для продукта',
    )
  })

  it('rejects recipe draft with unit', () => {
    assert.throws(
      () =>
        parseMealPlanDraft(
          {
            date: '2026-03-15',
            slot: 'lunch',
            recipeId: 'recipe-1',
            unit: 'шт',
          },
          today,
        ),
      (error: unknown) =>
        error instanceof ApiError && error.message === 'Единица задаётся только для продукта',
    )
  })

  it('rejects product draft with recipeId', () => {
    assert.throws(
      () =>
        parseMealPlanDraft(
          {
            date: '2026-03-15',
            slot: 'lunch',
            kind: 'product',
            productId: 'product-1',
            recipeId: 'recipe-1',
            quantity: 1,
          },
          today,
        ),
      (error: unknown) =>
        error instanceof ApiError && error.message === 'Для продукта не указывайте recipeId',
    )
  })

  it('rejects non-positive product quantity', () => {
    assert.throws(
      () =>
        parseMealPlanDraft(
          {
            date: '2026-03-15',
            slot: 'lunch',
            kind: 'product',
            productId: 'product-1',
            quantity: 0,
          },
          today,
        ),
      (error: unknown) =>
        error instanceof ApiError &&
        error.message === 'Количество должно быть положительным числом',
    )
  })

  it('rejects an invalid product role', () => {
    assert.throws(
      () =>
        parseMealPlanDraft(
          {
            date: '2026-03-15',
            slot: 'lunch',
            kind: 'product',
            productId: 'product-1',
            quantity: 1,
            role: 'extra',
          },
          today,
        ),
      (error: unknown) =>
        error instanceof ApiError && error.message === 'Укажите роль: main или side',
    )
  })

  it('rejects a past date', () => {
    assert.throws(
      () =>
        parseMealPlanDraft(
          {
            date: '2026-03-10',
            slot: 'lunch',
            recipeId: 'recipe-1',
          },
          today,
        ),
      (error: unknown) =>
        error instanceof ApiError && error.message === 'Нельзя добавить блюдо на прошедшую дату',
    )
  })
})

describe('parseMealPlanEntryPatch', () => {
  it('accepts role only', () => {
    assert.deepEqual(parseMealPlanEntryPatch({ role: 'side' }), { role: 'side' })
  })

  it('accepts quantity only', () => {
    assert.deepEqual(parseMealPlanEntryPatch({ quantity: 3 }), { quantity: 3 })
  })

  it('accepts role and quantity', () => {
    assert.deepEqual(parseMealPlanEntryPatch({ role: 'main', quantity: 1.5 }), {
      role: 'main',
      quantity: 1.5,
    })
  })

  it('rejects an empty patch', () => {
    assert.throws(
      () => parseMealPlanEntryPatch({}),
      (error: unknown) =>
        error instanceof ApiError && error.message === 'Укажите role, quantity или режим порций',
    )
  })

  it('rejects an invalid role', () => {
    assert.throws(
      () => parseMealPlanEntryPatch({ role: 'extra' }),
      (error: unknown) =>
        error instanceof ApiError && error.message === 'Укажите роль: main или side',
    )
  })

  it('rejects a non-positive quantity', () => {
    assert.throws(
      () => parseMealPlanEntryPatch({ quantity: 0 }),
      (error: unknown) =>
        error instanceof ApiError &&
        error.message === 'Количество должно быть положительным числом',
    )
  })

  it('accepts a portions patch and an eaters patch', () => {
    assert.deepEqual(parseMealPlanEntryPatch({ servingMode: 'portions', portions: 3 }), {
      servingMode: 'portions',
      portions: 3,
    })
    assert.deepEqual(
      parseMealPlanEntryPatch({ servingMode: 'eaters', eaterMemberIds: [' member-1 '] }),
      { servingMode: 'eaters', eaterMemberIds: ['member-1'] },
    )
  })

  it('rejects an unknown serving mode, fractional portions and duplicate eaters', () => {
    assert.throws(
      () => parseMealPlanEntryPatch({ servingMode: 'share' }),
      (error: unknown) =>
        error instanceof ApiError && error.message === 'Укажите servingMode: portions или eaters',
    )
    assert.throws(
      () => parseMealPlanEntryPatch({ portions: 1.5 }),
      (error: unknown) =>
        error instanceof ApiError &&
        error.message === 'Порции должны быть целым числом не меньше 1',
    )
    assert.throws(
      () => parseMealPlanEntryPatch({ eaterMemberIds: [] }),
      (error: unknown) => error instanceof ApiError && error.message === 'Укажите eaterMemberIds',
    )
    assert.throws(
      () => parseMealPlanEntryPatch({ eaterMemberIds: ['member-1', 'member-1'] }),
      (error: unknown) =>
        error instanceof ApiError && error.message === 'Едоки не должны повторяться',
    )
  })
})

describe('isPastCalendarDate', () => {
  const today = new Date(2026, 2, 11)

  it('marks yesterday as past and today as current', () => {
    assert.equal(isPastCalendarDate('2026-03-10', today), true)
    assert.equal(isPastCalendarDate('2026-03-11', today), false)
  })
})
