import { MEAL_SLOTS, type MealSlot } from '../meal-plan/meal-plan'
import {
  ACTIVITY_LEVELS,
  ACTIVITY_MULTIPLIERS,
  AVERAGE_ANTHROPOMETRY,
  BREAKFAST_MAIN_SHARE,
  CHILD_AGE_YEARS,
  CHILD_DAILY_KCAL_STUB,
  DINNER_MAIN_SHARE,
  FAMILY_SEXES,
  LIGHT_SLOT_CAP_KCAL,
  LIGHT_SLOT_COUNT,
  LIGHT_SLOT_SHARE,
  type ActivityLevel,
  type FamilySex,
} from './family-norms-config'

export type DailyNormInput = {
  ageYears: number
  sex: FamilySex
  activity: ActivityLevel
  heightCm?: number | null
  weightKg?: number | null
  dailyKcalOverride?: number | null
}

export type DailyNorm = {
  calculatedDailyKcal: number
  dailyKcal: number
  isChild: boolean
  usedAverageAnthropometry: boolean
  slotTargets: Record<MealSlot, number>
}

const LIGHT_SLOTS = ['snack', 'afternoon', 'late'] as const

export function slotTargetsFromDailyKcal(dailyKcal: number): Record<MealSlot, number> {
  const daily = requirePositiveInteger(dailyKcal, 'dailyKcal')
  const lightBudget = Math.min(
    LIGHT_SLOT_COUNT * LIGHT_SLOT_CAP_KCAL,
    Math.round(daily * LIGHT_SLOT_SHARE),
  )
  const lightSlot = Math.min(Math.floor(lightBudget / LIGHT_SLOT_COUNT), LIGHT_SLOT_CAP_KCAL)
  const mainBudget = daily - LIGHT_SLOT_COUNT * lightSlot
  const breakfast = Math.round(mainBudget * BREAKFAST_MAIN_SHARE)
  const dinner = Math.round(mainBudget * DINNER_MAIN_SHARE)
  const lunch = mainBudget - breakfast - dinner

  const targets = emptySlotTargets()
  targets.breakfast = breakfast
  targets.lunch = lunch
  targets.dinner = dinner
  for (const slot of LIGHT_SLOTS) {
    targets[slot] = lightSlot
  }
  return targets
}

export function calcDailyNorm(input: DailyNormInput): DailyNorm {
  const ageYears = requireNonNegativeAge(input.ageYears)
  const sex = requireSex(input.sex)
  requireActivity(input.activity)

  const isChild = ageYears < CHILD_AGE_YEARS
  const calculated = isChild
    ? childDailyKcal(ageYears, sex)
    : adultDailyKcal(ageYears, sex, input.activity, input.heightCm, input.weightKg)
  const dailyKcal = applyDailyOverride(calculated.kcal, input.dailyKcalOverride)

  return {
    calculatedDailyKcal: calculated.kcal,
    dailyKcal,
    isChild,
    usedAverageAnthropometry: calculated.usedAverageAnthropometry,
    slotTargets: slotTargetsFromDailyKcal(dailyKcal),
  }
}

function adultDailyKcal(
  ageYears: number,
  sex: FamilySex,
  activity: ActivityLevel,
  heightCm: number | null | undefined,
  weightKg: number | null | undefined,
): { kcal: number; usedAverageAnthropometry: boolean } {
  const anthropometry = resolveAdultAnthropometry(sex, heightCm, weightKg)
  const bmr = mifflinBmr(sex, anthropometry.weightKg, anthropometry.heightCm, ageYears)
  return {
    kcal: Math.round(bmr * ACTIVITY_MULTIPLIERS[activity]),
    usedAverageAnthropometry: anthropometry.usedAverage,
  }
}

function childDailyKcal(
  ageYears: number,
  sex: FamilySex,
): {
  kcal: number
  usedAverageAnthropometry: boolean
} {
  const ageIndex = Math.min(Math.floor(ageYears), CHILD_AGE_YEARS - 1)
  const kcal = CHILD_DAILY_KCAL_STUB[sex][ageIndex]
  if (kcal === undefined) {
    throw new Error('нет детской нормы для этого возраста')
  }
  return { kcal, usedAverageAnthropometry: false }
}

function mifflinBmr(sex: FamilySex, weightKg: number, heightCm: number, ageYears: number): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * ageYears
  return sex === 'm' ? base + 5 : base - 161
}

function resolveAdultAnthropometry(
  sex: FamilySex,
  heightCm: number | null | undefined,
  weightKg: number | null | undefined,
): { weightKg: number; heightCm: number; usedAverage: boolean } {
  if (heightCm == null || weightKg == null) {
    const average = AVERAGE_ANTHROPOMETRY[sex]
    return { ...average, usedAverage: true }
  }
  return {
    heightCm: requirePositiveNumber(heightCm, 'heightCm'),
    weightKg: requirePositiveNumber(weightKg, 'weightKg'),
    usedAverage: false,
  }
}

function applyDailyOverride(calculated: number, override: number | null | undefined): number {
  if (override == null) {
    return calculated
  }
  return requirePositiveInteger(override, 'dailyKcalOverride')
}

function emptySlotTargets(): Record<MealSlot, number> {
  const targets = {} as Record<MealSlot, number>
  for (const slot of MEAL_SLOTS) {
    targets[slot] = 0
  }
  return targets
}

function requireNonNegativeAge(ageYears: number): number {
  if (!Number.isFinite(ageYears) || ageYears < 0) {
    throw new Error('ageYears должен быть конечным числом не меньше 0')
  }
  return ageYears
}

function requireSex(sex: string): FamilySex {
  if (!(FAMILY_SEXES as readonly string[]).includes(sex)) {
    throw new Error('sex должен быть m или f')
  }
  return sex as FamilySex
}

function requireActivity(activity: string): ActivityLevel {
  if (!(ACTIVITY_LEVELS as readonly string[]).includes(activity)) {
    throw new Error('activity должен быть low, moderate, high или very_high')
  }
  return activity as ActivityLevel
}

function requirePositiveNumber(value: number, field: string): number {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${field} должен быть положительным числом`)
  }
  return value
}

function requirePositiveInteger(value: number, field: string): number {
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${field} должен быть целым числом не меньше 1`)
  }
  return value
}
