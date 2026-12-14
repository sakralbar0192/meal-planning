import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ApiError } from '../common/api-error'
import { parseMealPlanDraft, parseRangeQuery } from './meal-plan-validation'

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
        error instanceof ApiError &&
        error.message === 'Начало периода не может быть позже конца',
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
  it('accepts a valid draft and trims fields', () => {
    assert.deepEqual(
      parseMealPlanDraft({
        date: ' 2026-03-15 ',
        slot: ' lunch ',
        recipeId: ' recipe-1 ',
      }),
      {
        date: '2026-03-15',
        slot: 'lunch',
        recipeId: 'recipe-1',
      },
    )
  })

  it('rejects an unknown slot', () => {
    assert.throws(
      () =>
        parseMealPlanDraft({
          date: '2026-03-15',
          slot: 'brunch',
          recipeId: 'recipe-1',
        }),
      (error: unknown) =>
        error instanceof ApiError && error.message === 'Неизвестный приём пищи',
    )
  })

  it('rejects an empty recipe id', () => {
    assert.throws(
      () =>
        parseMealPlanDraft({
          date: '2026-03-15',
          slot: 'lunch',
          recipeId: '   ',
        }),
      (error: unknown) => error instanceof ApiError && error.message === 'Укажите рецепт',
    )
  })
})
