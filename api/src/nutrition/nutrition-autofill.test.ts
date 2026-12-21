import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { NutritionAutofillService } from './nutrition-autofill'
import type { NutritionAiService } from './nutrition-ai'
import { parseNutritionAiResponse } from './nutrition-ai'

function autofillWithAi(estimate: NutritionAiService['estimatePer100g']): NutritionAutofillService {
  return new NutritionAutofillService({ estimatePer100g: estimate } as NutritionAiService)
}

describe('NutritionAutofillService', () => {
  it('skips manual source even when macros are empty', async () => {
    const service = autofillWithAi(async () => ({
      kcal: 1,
      protein: 1,
      fat: 1,
      carbs: 1,
    }))
    const result = await service.fill({
      name: 'Помидоры',
      kcal: null,
      protein: null,
      fat: null,
      carbs: null,
      nutritionSource: 'manual',
    })
    assert.equal(result.nutritionSource, 'manual')
    assert.equal(result.kcal, null)
  })

  it('fills from reference without calling AI', async () => {
    let called = false
    const service = autofillWithAi(async () => {
      called = true
      return { kcal: 1, protein: 1, fat: 1, carbs: 1 }
    })
    const result = await service.fill({
      name: 'помидоры',
      kcal: null,
      protein: null,
      fat: null,
      carbs: null,
      nutritionSource: null,
    })
    assert.equal(called, false)
    assert.equal(result.nutritionSource, 'reference_ru')
    assert.equal(result.kcal, 18)
  })

  it('falls back to AI when reference misses', async () => {
    const service = autofillWithAi(async () => ({
      kcal: 50,
      protein: 2,
      fat: 1,
      carbs: 8,
    }))
    const result = await service.fill({
      name: 'Хлеб домашний',
      kcal: null,
      protein: null,
      fat: null,
      carbs: null,
      nutritionSource: null,
    })
    assert.equal(result.nutritionSource, 'ai')
    assert.equal(result.kcal, 50)
  })

  it('leaves fields empty when AI fails', async () => {
    const service = autofillWithAi(async () => null)
    const result = await service.fill({
      name: 'Хлеб домашний',
      kcal: null,
      protein: null,
      fat: null,
      carbs: null,
      nutritionSource: null,
    })
    assert.equal(result.nutritionSource, null)
    assert.equal(result.kcal, null)
  })
})

describe('parseNutritionAiResponse', () => {
  it('reads macros from JSON and rejects broken payloads', () => {
    assert.deepEqual(parseNutritionAiResponse('{"kcal":10,"protein":1,"fat":2,"carbs":3}'), {
      kcal: 10,
      protein: 1,
      fat: 2,
      carbs: 3,
    })
    assert.equal(parseNutritionAiResponse('not json'), null)
    assert.equal(parseNutritionAiResponse('{"kcal":-1,"protein":1,"fat":1,"carbs":1}'), null)
  })
})
