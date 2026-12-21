import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { FamilyMember } from '../family/family-member'
import type { MealPlanEntry } from '../meal-plan/meal-plan'
import type { Product } from '../products/product'
import type { Recipe } from '../recipes/recipe'
import {
  aggregateShoppingRows,
  ceilShoppingQuantity,
  scaleAmount,
  shoppingRowsForSlot,
} from './shopping-scale'

function member(id: string, lunch: number): FamilyMember {
  return {
    id,
    name: id,
    sex: 'm',
    birthDate: null,
    ageYears: 30,
    activity: 'moderate',
    heightCm: null,
    weightKg: null,
    isChild: false,
    dailyKcal: 2000,
    dailyKcalOverride: null,
    slotTargets: {
      breakfast: 400,
      snack: 150,
      lunch,
      afternoon: 150,
      dinner: 500,
      late: 150,
    },
  }
}

const borscht: Recipe = {
  id: 'borscht',
  title: 'Борщ',
  minutes: 40,
  servings: 4,
  description: '',
  ingredients: [
    {
      id: 'beet',
      name: 'Свёкла',
      amount: '400 г',
      category: 'Овощи',
      amountGrams: 400,
      kcal: 250,
      protein: 1,
      fat: 0,
      carbs: 9,
    },
    {
      id: 'onion',
      name: 'Лук',
      amount: '2 шт',
      category: 'Овощи',
      amountGrams: 150,
      kcal: 400,
      protein: 1,
      fat: 0,
      carbs: 9,
    },
  ],
  steps: [],
}

const bread: Product = {
  id: 'bread',
  name: 'Хлеб',
  brand: null,
  owner: 'user',
  defaultUnit: 'г',
  typicalPieceGrams: null,
  kcal: 100,
  protein: 8,
  fat: 3,
  carbs: 48,
  nutritionBasis: 'per100g',
  nutritionBasisGrams: null,
  nutritionSource: 'manual',
}

const lunchMain: MealPlanEntry = {
  id: 'main',
  date: '2026-03-15',
  slot: 'lunch',
  position: 0,
  kind: 'recipe',
  role: 'main',
  servingMode: 'eaters',
  eaterMemberIds: ['papa', 'daughter'],
  recipe: { id: 'borscht', title: 'Борщ', minutes: 40 },
}

const lunchSide: MealPlanEntry = {
  id: 'side',
  date: '2026-03-15',
  slot: 'lunch',
  position: 1,
  kind: 'product',
  role: 'side',
  product: { id: 'bread', name: 'Хлеб', defaultUnit: 'г' },
  quantity: 200,
  unit: 'г',
}

function amounts(entries: MealPlanEntry[], recipe: Recipe = borscht) {
  return aggregateShoppingRows(
    shoppingRowsForSlot(entries, new Map([['borscht', recipe]]), new Map([['bread', bread]]), [
      member('papa', 800),
      member('daughter', 500),
    ]),
  ).map((row) => [row.name, row.amount])
}

describe('shopping scale', () => {
  it('ceils pieces and grams and scales the section 13 borscht by 0.7', () => {
    assert.equal(ceilShoppingQuantity(1.2, 'шт'), 2)
    assert.equal(ceilShoppingQuantity(180.1, 'г'), 181)
    assert.equal(scaleAmount('400 г', 0.7), '280 г')
    assert.equal(scaleAmount('по вкусу', 0.7), 'по вкусу')

    assert.deepEqual(amounts([lunchMain, lunchSide]), [
      ['Лук', '2 шт'],
      ['Свёкла', '280 г'],
      ['Хлеб', '200 г'],
    ])
  })

  it('ceils the summed scaled quantity so 1.2 plus 1.2 buys 3', () => {
    const rows = aggregateShoppingRows([
      {
        name: 'Лук',
        amount: '1.2 шт',
        category: 'Овощи',
        date: '2026-03-15',
        slot: 'lunch',
        scaled: true,
      },
      {
        name: 'Лук',
        amount: '1.2 шт',
        category: 'Овощи',
        date: '2026-03-16',
        slot: 'lunch',
        scaled: true,
      },
    ])
    assert.equal(rows[0]?.amount, '3 шт')
  })

  it('scales a portions recipe by N / servings and a product main by P_j', () => {
    const recipeMain: MealPlanEntry = {
      ...lunchMain,
      servingMode: 'portions',
      portions: 6,
    }
    const productMain: MealPlanEntry = {
      id: 'cheese',
      date: '2026-03-15',
      slot: 'lunch',
      position: 1,
      kind: 'product',
      role: 'main',
      servingMode: 'portions',
      portions: 2,
      product: { id: 'bread', name: 'Хлеб', defaultUnit: 'г' },
      quantity: 50,
      unit: 'г',
    }
    assert.deepEqual(amounts([recipeMain, productMain]), [
      ['Лук', '3 шт'],
      ['Свёкла', '600 г'],
      ['Хлеб', '100 г'],
    ])
  })

  it('keeps planned amounts when eater shares cannot be calculated', () => {
    const incomplete: Recipe = {
      ...borscht,
      ingredients: borscht.ingredients.map((ingredient) => ({ ...ingredient, kcal: null })),
    }
    assert.deepEqual(amounts([lunchMain, lunchSide], incomplete), [
      ['Лук', '2 шт'],
      ['Свёкла', '400 г'],
      ['Хлеб', '200 г'],
    ])
  })
})
