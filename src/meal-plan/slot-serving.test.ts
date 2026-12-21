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
  portionsNote,
  shareLine,
  sideLineLabel,
  slotGoalsLine,
  slotWarningDetail,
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
  recipeServings: { soup: 4 },
  products: { bread: breadProduct },
}

describe('slot serving labels', () => {
  it('formats phone slot goals, shares and side copy from the lunch fixture', () => {
    assert.equal(slotGoalsLine([papa, daughter], 'lunch'), 'Папа T=800 · Дочка T=500 ккал')
    assert.equal(shareLine('Папа', 1.8), 'Папа · 1.8 порции')
    assert.equal(shareLine('Дочка', 1), 'Дочка · 1.0 порции')
    assert.equal(cookLine(2.8), 'Готовить на 2.8')
    assert.equal(cookLine(1), 'Готовить на 1.0')
    assert.equal(cookLine(0), 'Готовить на 0')
    assert.equal(shareLine('Папа', 0), 'Папа · 0 порций')
    assert.equal(sideLineLabel('Хлеб · 200 г', 200), 'Хлеб · 200 г · 200 ккал')
    assert.equal(equalShareLine(100), 'По 100 ккал каждому из едоков')
    assert.equal(equalShareLine(900, true), 'По 900 ккал каждому — больше цели слота')
    assert.equal(portionsNote(6, 4), 'На 6 порций · база рецепта 4')
    assert.equal(compactMainLabel(borscht, 'Борщ'), 'Борщ · едоки')
    assert.equal(
      slotWarningDetail(
        [
          { memberId: 'papa', sidesExceedTarget: true },
          { memberId: 'daughter', sidesExceedTarget: true },
        ],
        [papa, daughter],
      ),
      'Остаток на основные: 0 ккал у Папы и Дочки',
    )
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

  it('keeps mixed portions and eaters mains and warns when sides exceed the slot', () => {
    const kasha: MealPlanEntry = {
      ...borscht,
      id: 'kasha',
      servingMode: 'eaters',
      eaterMemberIds: ['daughter'],
      recipe: { id: 'porridge', title: 'Каша', minutes: 15 },
    }
    const mixed = tryCalcSlotShares(
      [{ ...borscht, servingMode: 'portions', portions: 6 }, kasha, bread],
      'lunch',
      { ...nutrition, recipePortionKcal: { soup: 400, porridge: 300 } },
    )
    assert.ok(mixed)
    assert.equal(mixed.mains[0]?.portionsToCook, 6)
    assert.deepEqual(mixed.mains[1]?.shares, [{ memberId: 'daughter', portions: 1 }])
    assert.equal(mixed.sidesKcalEach, 200)

    const cakeProduct: Product = {
      ...breadProduct,
      id: 'cake',
      name: 'Торт',
      kcal: 200,
    }
    const cake: MealPlanEntry = {
      ...bread,
      id: 'cake-entry',
      product: { id: 'cake', name: 'Торт', defaultUnit: 'г' },
      quantity: 900,
    }
    const warning = tryCalcSlotShares([borscht, cake], 'lunch', {
      ...nutrition,
      products: { cake: cakeProduct },
    })
    assert.ok(warning)
    assert.equal(warning.warning, true)
    assert.equal(warning.mains[0]?.portionsToCook, 0)
    assert.deepEqual(warning.mains[0]?.shares, [
      { memberId: 'papa', portions: 0 },
      { memberId: 'daughter', portions: 0 },
    ])
  })

  it('keeps at least one eater and defaults to the family list', () => {
    assert.deepEqual(defaultEaterIds([papa, daughter]), ['papa', 'daughter'])
    assert.deepEqual(nextEaterIds(['papa', 'daughter'], 'papa', ['papa', 'daughter']), ['daughter'])
    assert.equal(nextEaterIds(['papa'], 'papa', ['papa', 'daughter']), null)
  })
})
