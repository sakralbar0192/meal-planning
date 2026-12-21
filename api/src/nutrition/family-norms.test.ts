import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { CHILD_DAILY_KCAL_STUB, LIGHT_SLOT_CAP_KCAL } from './family-norms-config'
import { calcDailyNorm, slotTargetsFromDailyKcal } from './family-norms'

const adultMan = {
  ageYears: 30,
  sex: 'm' as const,
  activity: 'moderate' as const,
  heightCm: 180,
  weightKg: 80,
}

describe('calcDailyNorm', () => {
  it('counts adult Mifflin basal rate times activity', () => {
    const result = calcDailyNorm(adultMan)
    // 10*80 + 6.25*180 - 5*30 + 5 = 1780; 1780 * 1.375 = 2447.5 → 2448
    assert.equal(result.isChild, false)
    assert.equal(result.usedAverageAnthropometry, false)
    assert.equal(result.calculatedDailyKcal, 2448)
    assert.equal(result.dailyKcal, 2448)
  })

  it('uses average anthropometry when height or weight is missing', () => {
    const result = calcDailyNorm({
      ageYears: 30,
      sex: 'm',
      activity: 'moderate',
    })
    // 10*70 + 6.25*175 - 5*30 + 5 = 1648.75; 1648.75 * 1.375 = 2267.03125 → 2267
    assert.equal(result.usedAverageAnthropometry, true)
    assert.equal(result.calculatedDailyKcal, 2267)
  })

  it('keeps age 17 on the child stub even when height and weight are set', () => {
    const result = calcDailyNorm({
      ageYears: 17,
      sex: 'f',
      activity: 'very_high',
      heightCm: 170,
      weightKg: 60,
    })
    assert.equal(result.isChild, true)
    assert.equal(result.usedAverageAnthropometry, false)
    assert.equal(result.calculatedDailyKcal, CHILD_DAILY_KCAL_STUB.f[17])
    assert.equal(result.dailyKcal, CHILD_DAILY_KCAL_STUB.f[17])
  })

  it('uses Mifflin from age 18', () => {
    const result = calcDailyNorm({
      ageYears: 18,
      sex: 'f',
      activity: 'low',
      heightCm: 165,
      weightKg: 60,
    })
    // 10*60 + 6.25*165 - 5*18 - 161 = 1380.25; 1380.25 * 1.2 = 1656.3 → 1656
    assert.equal(result.isChild, false)
    assert.equal(result.calculatedDailyKcal, 1656)
  })

  it('lets a positive override replace the calculated day and rebuild slots', () => {
    const result = calcDailyNorm({
      ...adultMan,
      dailyKcalOverride: 2200,
    })
    assert.equal(result.calculatedDailyKcal, 2448)
    assert.equal(result.dailyKcal, 2200)
    assert.deepEqual(result.slotTargets, slotTargetsFromDailyKcal(2200))
  })
})

describe('slotTargetsFromDailyKcal', () => {
  it('caps a light slot at 150 for a large day and keeps the six-slot sum', () => {
    const targets = slotTargetsFromDailyKcal(4000)
    assert.equal(targets.snack, LIGHT_SLOT_CAP_KCAL)
    assert.equal(targets.afternoon, LIGHT_SLOT_CAP_KCAL)
    assert.equal(targets.late, LIGHT_SLOT_CAP_KCAL)
    assert.equal(sumSlots(targets), 4000)
  })

  it('keeps a child-sized day below the light-slot cap', () => {
    const daily = CHILD_DAILY_KCAL_STUB.f[5]
    const targets = slotTargetsFromDailyKcal(daily)
    assert.ok(targets.snack < LIGHT_SLOT_CAP_KCAL)
    assert.equal(targets.snack, targets.afternoon)
    assert.equal(targets.afternoon, targets.late)
    assert.equal(sumSlots(targets), daily)
  })

  it('puts main-budget rounding into lunch', () => {
    // D=1873 → L=93, M=1594; 30% = 478.2 → 478, lunch absorbs the rest
    const targets = slotTargetsFromDailyKcal(1873)
    assert.equal(targets.snack, 93)
    assert.equal(targets.breakfast, 478)
    assert.equal(targets.dinner, 478)
    assert.equal(targets.lunch, 638)
    assert.equal(sumSlots(targets), 1873)
  })
})

function sumSlots(targets: Record<string, number>): number {
  return Object.values(targets).reduce((sum, value) => sum + value, 0)
}
