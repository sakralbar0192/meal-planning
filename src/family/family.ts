import { MEAL_SLOT_LABELS, type MealSlot } from '../meal-plan/meal-plan.ts'

export const FAMILY_SEXES = ['m', 'f'] as const
export type FamilySex = (typeof FAMILY_SEXES)[number]

export const ACTIVITY_LEVELS = ['low', 'moderate', 'high', 'very_high'] as const
export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number]

export const FAMILY_DISCLAIMER =
  'Оценки калорий и норм — для планирования семейного меню, это не медицинская рекомендация.'

export const ACTIVITY_OPTIONS: { value: ActivityLevel; label: string }[] = [
  { value: 'low', label: 'Малоподвижный' },
  { value: 'moderate', label: 'Умеренно активный' },
  { value: 'high', label: 'Активный' },
  { value: 'very_high', label: 'Очень активный' },
]

export const MAIN_SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner']
export const LIGHT_SLOTS: MealSlot[] = ['snack', 'afternoon', 'late']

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
  ageYears: number
  activity: ActivityLevel
  heightCm: number | null
  weightKg: number | null
}

export type FamilyMemberPatch = FamilyMemberDraft & {
  birthDate: null
  dailyKcal?: number
}

export type FamilyFormInputs = {
  name: string
  sex: FamilySex
  ageYears: string
  activity: ActivityLevel
  heightCm: string
  weightKg: string
}

export function isFamilySex(value: string): value is FamilySex {
  return (FAMILY_SEXES as readonly string[]).includes(value)
}

export function isActivityLevel(value: string): value is ActivityLevel {
  return (ACTIVITY_LEVELS as readonly string[]).includes(value)
}

export function memberBadge(isChild: boolean): string {
  return isChild ? 'Ребёнок · ВОЗ' : 'Взрослый'
}

export function dailyNormLine(kcal: number): string {
  return `${kcal} ккал / сутки`
}

export function dailyNormValue(kcal: number): string {
  return `${kcal} ккал`
}

export function slotKcalLine(kcal: number): string {
  return `${kcal} ккал`
}

export function slotLabel(slot: MealSlot): string {
  return MEAL_SLOT_LABELS[slot]
}

export function emptyFamilyForm(): FamilyFormInputs {
  return {
    name: '',
    sex: 'm',
    ageYears: '',
    activity: 'moderate',
    heightCm: '',
    weightKg: '',
  }
}

export function formFromMember(member: FamilyMember): FamilyFormInputs {
  return {
    name: member.name,
    sex: member.sex,
    ageYears: String(member.ageYears),
    activity: member.activity,
    heightCm: member.heightCm === null ? '' : String(member.heightCm),
    weightKg: member.weightKg === null ? '' : String(member.weightKg),
  }
}

export function familyNameError(name: string): string {
  return name.trim() === '' ? 'Введите имя' : ''
}

export function familyAgeError(ageYears: string): string {
  return parseAgeYears(ageYears) === null ? 'Укажите возраст' : ''
}

export function parseAgeYears(value: string): number | null {
  const trimmed = value.trim().replace(',', '.')
  if (trimmed === '' || !/^\d+(\.\d+)?$/.test(trimmed)) return null
  const parsed = Number(trimmed)
  if (!Number.isFinite(parsed) || parsed < 0) return null
  return parsed
}

export function parseOptionalMeasure(value: string): number | null | undefined {
  const trimmed = value.trim().replace(',', '.')
  if (trimmed === '') return null
  if (!/^\d+(\.\d+)?$/.test(trimmed)) return undefined
  const parsed = Number(trimmed)
  if (!Number.isFinite(parsed) || !(parsed > 0)) return undefined
  return parsed
}

export function parseDailyKcal(value: string): number | null {
  const trimmed = value.trim()
  if (!/^\d+$/.test(trimmed)) return null
  const parsed = Number(trimmed)
  if (!Number.isInteger(parsed) || parsed < 1) return null
  return parsed
}

export function draftFromForm(form: FamilyFormInputs): FamilyMemberDraft | null {
  const ageYears = parseAgeYears(form.ageYears)
  const heightCm = parseOptionalMeasure(form.heightCm)
  const weightKg = parseOptionalMeasure(form.weightKg)
  if (
    familyNameError(form.name) !== '' ||
    ageYears === null ||
    heightCm === undefined ||
    weightKg === undefined
  ) {
    return null
  }
  return {
    name: form.name.trim(),
    sex: form.sex,
    ageYears,
    activity: form.activity,
    heightCm,
    weightKg,
  }
}

export function patchFromForm(
  form: FamilyFormInputs,
  dailyKcal?: number,
): FamilyMemberPatch | null {
  const draft = draftFromForm(form)
  if (!draft) return null
  return dailyKcal === undefined
    ? { ...draft, birthDate: null }
    : { ...draft, birthDate: null, dailyKcal }
}

export function needsAnthropometryHint(member: {
  isChild: boolean
  heightCm: number | null
  weightKg: number | null
}): boolean {
  return member.isChild || member.heightCm === null || member.weightKg === null
}

export function anthropometryHint(isChild: boolean): string {
  return isChild
    ? 'Норма по ВОЗ · уточните рост и вес для более точной оценки'
    : 'Уточните рост и вес для более точной оценки'
}

export function normalizeFamilyMember(raw: FamilyMember): FamilyMember {
  return {
    ...raw,
    birthDate: raw.birthDate ?? null,
    heightCm: raw.heightCm ?? null,
    weightKg: raw.weightKg ?? null,
    dailyKcalOverride: raw.dailyKcalOverride ?? null,
  }
}
