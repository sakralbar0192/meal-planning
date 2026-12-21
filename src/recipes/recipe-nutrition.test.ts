import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { Ingredient } from './recipe.ts'
import {
  calcRecipeNutrition,
  gramsHintTitle,
  ingredientBadgeSource,
  parseAmountGramsInput,
  recipeNutritionBadge,
  recipeNutritionView,
} from './recipe-nutrition.ts'

function ingredient(
  fields: Partial<Ingredient> & Pick<Ingredient, 'id' | 'name' | 'amount'>,
): Ingredient {
  return {
    kcal: null,
    protein: null,
    fat: null,
    carbs: null,
    nutritionSource: null,
    amountGrams: null,
    ...fields,
  }
}

describe('parseAmountGramsInput', () => {
  it('reads empty as missing and accepts a positive number', () => {
    assert.equal(parseAmountGramsInput(''), null)
    assert.equal(parseAmountGramsInput(' 720 '), 720)
    assert.equal(parseAmountGramsInput('12,5'), 12.5)
  })

  it('rejects zero, negative, and junk', () => {
    assert.equal(parseAmountGramsInput('0'), undefined)
    assert.equal(parseAmountGramsInput('-2'), undefined)
    assert.equal(parseAmountGramsInput('abc'), undefined)
  })
})

describe('gramsHintTitle', () => {
  it('keeps the original amount string', () => {
    assert.equal(gramsHintTitle('4 шт', 720), '4 шт → ≈ 720 г')
  })
})

describe('calcRecipeNutrition', () => {
  it('sums per-100 g macros and divides by servings', () => {
    const totals = calcRecipeNutrition(
      [
        ingredient({
          id: 'i1',
          name: 'Паста',
          amount: '400 г',
          amountGrams: 400,
          kcal: 350,
          protein: 12,
          fat: 1.5,
          carbs: 72,
        }),
        ingredient({
          id: 'i2',
          name: 'Помидоры',
          amount: '4 шт',
          amountGrams: 720,
          kcal: 18,
          protein: 0.9,
          fat: 0.2,
          carbs: 3.9,
        }),
      ],
      4,
    )
    assert.equal(totals.complete, true)
    assert.equal(totals.dish.kcal, 1529.6)
    assert.equal(totals.portion.kcal, 382.4)
  })

  it('marks the recipe incomplete when grams or macros are missing', () => {
    const totals = calcRecipeNutrition(
      [
        ingredient({
          id: 'i1',
          name: 'Паста',
          amount: '400 г',
          amountGrams: 400,
          kcal: 350,
          protein: 12,
          fat: 1.5,
          carbs: 72,
        }),
        ingredient({ id: 'i2', name: 'Базилик', amount: 'пучок' }),
      ],
      4,
    )
    assert.equal(totals.complete, false)
  })
})

describe('recipeNutritionView', () => {
  it('shows dashes and the partial note when the sum is incomplete', () => {
    const view = recipeNutritionView(
      [ingredient({ id: 'i1', name: 'Базилик', amount: 'пучок', nutritionSource: 'reference_ru' })],
      4,
    )
    assert.equal(view.complete, false)
    assert.equal(view.dishKcal, '— ккал')
    assert.equal(view.dishMacros, 'Б — · Ж — · У —')
    assert.equal(view.note, 'Часть ингредиентов ещё без КБЖУ — сумма появится после дозаполнения.')
    assert.equal(view.badge, 'reference')
  })

  it('formats filled totals and the servings note', () => {
    const view = recipeNutritionView(
      [
        ingredient({
          id: 'i1',
          name: 'Паста',
          amount: '400 г',
          amountGrams: 100,
          kcal: 1680,
          protein: 58,
          fat: 42,
          carbs: 248,
          nutritionSource: 'reference_ru',
        }),
      ],
      4,
    )
    assert.equal(view.complete, true)
    assert.equal(view.dishKcal, '1680 ккал')
    assert.equal(view.dishMacros, 'Б 58 · Ж 42 · У 248')
    assert.equal(view.portionKcal, '420 ккал')
    assert.equal(view.portionMacros, 'Б 14.5 · Ж 10.5 · У 62')
    assert.equal(view.note, 'Сумма сырых ингредиентов / 4 порции.')
  })
})

describe('recipeNutritionBadge', () => {
  it('prefers AI, then manual, then reference', () => {
    assert.equal(
      recipeNutritionBadge([
        ingredient({ id: 'i1', name: 'A', amount: '1 г', nutritionSource: 'reference_ru' }),
        ingredient({ id: 'i2', name: 'B', amount: '1 г', nutritionSource: 'ai' }),
      ]),
      'ai',
    )
    assert.equal(
      recipeNutritionBadge([
        ingredient({ id: 'i1', name: 'A', amount: '1 г', nutritionSource: 'reference_ru' }),
        ingredient({ id: 'i2', name: 'B', amount: '1 г', nutritionSource: 'manual' }),
      ]),
      'manual',
    )
    assert.equal(
      recipeNutritionBadge([
        ingredient({ id: 'i1', name: 'A', amount: '1 г', nutritionSource: 'reference_ru' }),
      ]),
      'reference',
    )
  })
})

describe('ingredientBadgeSource', () => {
  it('switches to manual after a macro edit and hides the badge when empty', () => {
    assert.equal(
      ingredientBadgeSource({
        dirty: false,
        macros: { kcal: 18, protein: 0.9, fat: 0.2, carbs: 3.9 },
        savedSource: 'reference_ru',
      }),
      'reference',
    )
    assert.equal(
      ingredientBadgeSource({
        dirty: true,
        macros: { kcal: 20, protein: 0.9, fat: 0.2, carbs: 3.9 },
        savedSource: 'reference_ru',
      }),
      'manual',
    )
    assert.equal(
      ingredientBadgeSource({
        dirty: true,
        macros: { kcal: null, protein: null, fat: null, carbs: null },
        savedSource: 'reference_ru',
      }),
      null,
    )
  })
})
