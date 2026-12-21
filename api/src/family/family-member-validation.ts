import { badRequest } from '../common/api-error'
import { parseDateParam } from '../meal-plan/meal-plan-validation'
import {
  ACTIVITY_LEVELS,
  FAMILY_SEXES,
  type ActivityLevel,
  type FamilySex,
} from '../nutrition/family-norms-config'
import { todayIsoDate } from './family-age'
import type { FamilyMemberDraft, FamilyMemberPatch, FamilyMemberRecord } from './family-member'

export function parseFamilyMemberDraft(body: unknown, today = new Date()): FamilyMemberDraft {
  if (!isRecord(body)) {
    throw badRequest('Тело запроса должно быть объектом')
  }

  const draft: FamilyMemberDraft = {
    name: requireName(body.name),
    sex: requireSex(body.sex),
    birthDate: parseOptionalBirthDate(body.birthDate, today),
    ageYears: parseOptionalAgeYears(body.ageYears),
    activity: requireActivity(body.activity),
    heightCm: parseOptionalPositive(body.heightCm, 'Рост'),
    weightKg: parseOptionalPositive(body.weightKg, 'Вес'),
  }
  assertHasAgeSource(draft)
  return draft
}

export function parseFamilyMemberPatch(body: unknown, today = new Date()): FamilyMemberPatch {
  if (!isRecord(body)) {
    throw badRequest('Тело запроса должно быть объектом')
  }

  const patch: FamilyMemberPatch = {}
  if ('name' in body) {
    patch.name = requireName(body.name)
  }
  if ('sex' in body) {
    patch.sex = requireSex(body.sex)
  }
  if ('birthDate' in body) {
    patch.birthDate = parseOptionalBirthDate(body.birthDate, today)
  }
  if ('ageYears' in body) {
    patch.ageYears = parseOptionalAgeYears(body.ageYears)
  }
  if ('activity' in body) {
    patch.activity = requireActivity(body.activity)
  }
  if ('heightCm' in body) {
    patch.heightCm = parseOptionalPositive(body.heightCm, 'Рост')
  }
  if ('weightKg' in body) {
    patch.weightKg = parseOptionalPositive(body.weightKg, 'Вес')
  }
  if ('dailyKcal' in body) {
    patch.dailyKcal = requirePositiveInteger(body.dailyKcal, 'Суточная норма')
  }

  if (
    patch.name === undefined &&
    patch.sex === undefined &&
    patch.birthDate === undefined &&
    patch.ageYears === undefined &&
    patch.activity === undefined &&
    patch.heightCm === undefined &&
    patch.weightKg === undefined &&
    patch.dailyKcal === undefined
  ) {
    throw badRequest('Укажите хотя бы одно поле для обновления')
  }

  return patch
}

export function assertFamilyMemberAgeSource(
  record: Pick<FamilyMemberRecord, 'birthDate' | 'ageYears'>,
): void {
  assertHasAgeSource(record)
}

function assertHasAgeSource(record: { birthDate: string | null; ageYears: number | null }): void {
  if (record.birthDate === null && record.ageYears === null) {
    throw badRequest('Укажите дату рождения или возраст')
  }
}

function requireName(value: unknown): string {
  if (typeof value !== 'string') {
    throw badRequest('Введите имя')
  }
  const trimmed = value.trim()
  if (trimmed === '') {
    throw badRequest('Введите имя')
  }
  return trimmed
}

function requireSex(value: unknown): FamilySex {
  if (typeof value !== 'string' || !(FAMILY_SEXES as readonly string[]).includes(value)) {
    throw badRequest('Укажите пол: m или f')
  }
  return value as FamilySex
}

function requireActivity(value: unknown): ActivityLevel {
  if (typeof value !== 'string' || !(ACTIVITY_LEVELS as readonly string[]).includes(value)) {
    throw badRequest('Укажите активность: low, moderate, high или very_high')
  }
  return value as ActivityLevel
}

function parseOptionalBirthDate(value: unknown, today: Date): string | null {
  if (value === undefined || value === null || value === '') {
    return null
  }
  const birthDate = parseDateParam(value, 'дату рождения')
  if (birthDate > todayIsoDate(today)) {
    throw badRequest('Дата рождения не может быть в будущем')
  }
  return birthDate
}

function parseOptionalAgeYears(value: unknown): number | null {
  if (value === undefined || value === null || value === '') {
    return null
  }
  const parsed = parseNumber(value, 'Возраст')
  if (parsed < 0) {
    throw badRequest('Возраст должен быть числом не меньше 0')
  }
  return parsed
}

function parseOptionalPositive(value: unknown, label: string): number | null {
  if (value === undefined || value === null || value === '') {
    return null
  }
  const parsed = parseNumber(value, label)
  if (!(parsed > 0)) {
    throw badRequest(`${label} должен быть положительным числом`)
  }
  return parsed
}

function requirePositiveInteger(value: unknown, label: string): number {
  const parsed = parseNumber(value, label)
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw badRequest(`${label} должна быть целым числом не меньше 1`)
  }
  return parsed
}

function parseNumber(value: unknown, label: string): number {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed === '' || !/^\d+(\.\d+)?$/.test(trimmed)) {
      throw badRequest(`${label} должен быть числом`)
    }
    const parsed = Number(trimmed)
    if (!Number.isFinite(parsed)) {
      throw badRequest(`${label} должен быть числом`)
    }
    return parsed
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw badRequest(`${label} должен быть числом`)
  }
  return value
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
