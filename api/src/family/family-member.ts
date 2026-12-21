import type { MealSlot } from '../meal-plan/meal-plan'
import { calcDailyNorm } from '../nutrition/family-norms'
import type { ActivityLevel, FamilySex } from '../nutrition/family-norms-config'
import { effectiveAgeYears } from './family-age'

export type FamilyMemberRecord = {
  id: string
  name: string
  sex: FamilySex
  birthDate: string | null
  ageYears: number | null
  activity: ActivityLevel
  heightCm: number | null
  weightKg: number | null
  dailyKcalOverride: number | null
}

export type FamilyMember = {
  id: string
  name: string
  sex: FamilySex
  birthDate: string | null
  ageYears: number
  activity: ActivityLevel
  heightCm: number | null
  weightKg: number | null
  isChild: boolean
  dailyKcal: number
  dailyKcalOverride: number | null
  slotTargets: Record<MealSlot, number>
}

export type FamilyMemberDraft = {
  name: string
  sex: FamilySex
  birthDate: string | null
  ageYears: number | null
  activity: ActivityLevel
  heightCm: number | null
  weightKg: number | null
}

export type FamilyMemberPatch = {
  name?: string
  sex?: FamilySex
  birthDate?: string | null
  ageYears?: number | null
  activity?: ActivityLevel
  heightCm?: number | null
  weightKg?: number | null
  dailyKcal?: number
}

export function copyFamilyMemberRecord(record: FamilyMemberRecord): FamilyMemberRecord {
  return { ...record }
}

export function createFamilyMemberRecord(draft: FamilyMemberDraft, id: string): FamilyMemberRecord {
  return {
    id,
    name: draft.name,
    sex: draft.sex,
    birthDate: draft.birthDate,
    ageYears: draft.ageYears,
    activity: draft.activity,
    heightCm: draft.heightCm,
    weightKg: draft.weightKg,
    dailyKcalOverride: null,
  }
}

export function applyFamilyMemberPatch(
  record: FamilyMemberRecord,
  patch: FamilyMemberPatch,
): FamilyMemberRecord {
  return {
    ...record,
    name: patch.name ?? record.name,
    sex: patch.sex ?? record.sex,
    birthDate: patch.birthDate !== undefined ? patch.birthDate : record.birthDate,
    ageYears: patch.ageYears !== undefined ? patch.ageYears : record.ageYears,
    activity: patch.activity ?? record.activity,
    heightCm: patch.heightCm !== undefined ? patch.heightCm : record.heightCm,
    weightKg: patch.weightKg !== undefined ? patch.weightKg : record.weightKg,
    dailyKcalOverride: patch.dailyKcal !== undefined ? patch.dailyKcal : record.dailyKcalOverride,
  }
}

export function toFamilyMember(record: FamilyMemberRecord, today: Date): FamilyMember {
  const ageYears = effectiveAgeYears(record, today)
  const norm = calcDailyNorm({
    ageYears,
    sex: record.sex,
    activity: record.activity,
    heightCm: record.heightCm,
    weightKg: record.weightKg,
    dailyKcalOverride: record.dailyKcalOverride,
  })

  return {
    id: record.id,
    name: record.name,
    sex: record.sex,
    birthDate: record.birthDate,
    ageYears,
    activity: record.activity,
    heightCm: record.heightCm,
    weightKg: record.weightKg,
    isChild: norm.isChild,
    dailyKcal: norm.dailyKcal,
    dailyKcalOverride: record.dailyKcalOverride,
    slotTargets: norm.slotTargets,
  }
}
