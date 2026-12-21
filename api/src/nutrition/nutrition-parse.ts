import { badRequest } from '../common/api-error'
import { isNutritionBasis, type NutritionBasis, type NutritionMacros } from './nutrition'

export function parseOptionalMacro(value: unknown, label: string): number | null {
  if (value === undefined || value === null || value === '') return null
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed === '') return null
    if (!/^\d+(\.\d+)?$/.test(trimmed)) {
      throw badRequest(`${label} должно быть числом не меньше нуля`)
    }
    return requireNonNegative(Number(trimmed), label)
  }
  if (typeof value !== 'number') {
    throw badRequest(`${label} должно быть числом не меньше нуля`)
  }
  return requireNonNegative(value, label)
}

export function parseMacrosFromRecord(body: Record<string, unknown>): NutritionMacros {
  return {
    kcal: 'kcal' in body ? parseOptionalMacro(body.kcal, 'Калории') : null,
    protein: 'protein' in body ? parseOptionalMacro(body.protein, 'Белки') : null,
    fat: 'fat' in body ? parseOptionalMacro(body.fat, 'Жиры') : null,
    carbs: 'carbs' in body ? parseOptionalMacro(body.carbs, 'Углеводы') : null,
  }
}

export function parseOptionalAmountGrams(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return null
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed === '') return null
    if (!/^\d+(\.\d+)?$/.test(trimmed)) {
      throw badRequest('Масса в граммах должна быть положительным числом')
    }
    return requirePositive(Number(trimmed), 'Масса в граммах должна быть положительным числом')
  }
  if (typeof value !== 'number') {
    throw badRequest('Масса в граммах должна быть положительным числом')
  }
  return requirePositive(value, 'Масса в граммах должна быть положительным числом')
}

export function parseNutritionBasis(value: unknown): NutritionBasis {
  if (value === undefined || value === null || value === '') return 'per100g'
  if (typeof value !== 'string' || !isNutritionBasis(value)) {
    throw badRequest('Укажите базу КБЖУ: per100g или perServing')
  }
  return value
}

export function parseNutritionBasisGrams(basis: NutritionBasis, value: unknown): number | null {
  if (basis === 'per100g') {
    if (value === undefined || value === null || value === '') return null
    throw badRequest('Граммы эталона нужны только для базы perServing')
  }
  const grams = parseOptionalAmountGrams(value)
  if (grams === null) {
    throw badRequest('Для базы perServing укажите граммы эталона')
  }
  return grams
}

export function macrosTouched(body: Record<string, unknown>): boolean {
  return 'kcal' in body || 'protein' in body || 'fat' in body || 'carbs' in body
}

function requireNonNegative(value: number, label: string): number {
  if (!Number.isFinite(value) || value < 0) {
    throw badRequest(`${label} должно быть числом не меньше нуля`)
  }
  return value
}

function requirePositive(value: number, message: string): number {
  if (!Number.isFinite(value) || !(value > 0)) {
    throw badRequest(message)
  }
  return value
}
