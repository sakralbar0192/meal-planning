import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { FamilyMember } from '../family/family.ts'
import type { Product } from '../products/product.ts'
import type { MealPlanEntry } from './meal-plan.ts'
import {
  compactMainLabel,
  cookLine,
  defaultEaterIds,
  equalShareLine,
  nextEaterIds,
  shareLine,
  sideLineLabel,
  slotGoalsLine,
  tryCalcSlotShares,
  type SlotServingNutrition,
} from './slot-serving.ts'

function member(id: string, name: string, lunch: number): FamilyMember {
  return {
    id,
    name,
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

const papa = member('papa', 'Папа', 800)
const daughter = member('daughter', 'Дочка', 500)

const borscht: MealPlanEntry = {
  id: 'borscht',
  date: '2026-03-11',
  slot: 'lunch',
  position: 0,
  kind: 'recipe',
  role: 'main',
  servingMode: 'eaters',
  eaterMemberIds: ['papa', 'daughter'],
  recipe: { id: 'soup', title: 'Борщ', minutes: 40 },
}

const bread: MealPlanEntry = {
  id: 'bread-entry',
  date: '2026-03-11',
  slot: 'lunch',
  position: 1,
  kind: 'product',
  role: 'side',
  product: { id: 'bread', name: 'Хлеб', defaultUnit: 'г' },
  quantity: 200,
  unit: 'г',
}

const breadProduct: Product = {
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

const nutrition: SlotServingNutrition = {
  family: [papa, daughter],
  recipePortionKcal: { soup: 400 },
  products: { bread: breadProduct },
}

describe('slot serving labels', () => {
  it('formats phone slot goals, shares and side copy from the lunch fixture', () => {
    assert.equal(slotGoalsLine([papa, daughter], 'lunch'), 'Папа T=800 · Дочка T=500 ккал')
    assert.equal(shareLine('Папа', 1.8), 'Папа · 1.8 порции')
    assert.equal(shareLine('Дочка', 1), 'Дочка · 1.0 порции')
    assert.equal(cookLine(2.8), 'Готовить на 2.8')
    assert.equal(sideLineLabel('Хлеб · 200 г', 200), 'Хлеб · 200 г · 200 ккал')
    assert.equal(equalShareLine(100), 'По 100 ккал каждому из едоков')
    assert.equal(compactMainLabel(borscht, 'Борщ'), 'Борщ · едоки')
  })

  it('computes lunch shares from recipe portion kcal and side product kcal', () => {
    const result = tryCalcSlotShares([borscht, bread], 'lunch', nutrition)
    assert.ok(result)
    assert.deepEqual(result.mains[0]?.shares, [
      { memberId: 'papa', portions: 1.8 },
      { memberId: 'daughter', portions: 1 },
    ])
    assert.equal(result.mains[0]?.portionsToCook, 2.8)
    assert.equal(result.sidesKcalEach, 100)
  })

  it('skips shares when a main has no portion kcal', () => {
    assert.equal(
      tryCalcSlotShares([borscht, bread], 'lunch', {
        ...nutrition,
        recipePortionKcal: { soup: null },
      }),
      null,
    )
  })

  it('keeps at least one eater and defaults to the family list', () => {
    assert.deepEqual(defaultEaterIds([papa, daughter]), ['papa', 'daughter'])
    assert.deepEqual(nextEaterIds(['papa', 'daughter'], 'papa', ['papa', 'daughter']), ['daughter'])
    assert.equal(nextEaterIds(['papa'], 'papa', ['papa', 'daughter']), null)
  })
})
