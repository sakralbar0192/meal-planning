import { badRequest } from '../common/api-error'
import { isProductUnit, type ProductUnit } from '../meal-plan/meal-plan'
import {
  parseMacrosFromRecord,
  parseNutritionBasis,
  parseNutritionBasisGrams,
  parseOptionalMacro,
} from '../nutrition/nutrition-parse'
import type { NutritionBasis } from '../nutrition/nutrition'
import type { ProductDraft, ProductPatch } from './product'

export function parseProductDraft(body: unknown): ProductDraft {
  if (!isRecord(body)) {
    throw badRequest('Тело запроса должно быть объектом')
  }

  const nutritionBasis = parseNutritionBasis(body.nutritionBasis)
  const macros = parseMacrosFromRecord(body)

  return {
    name: requireName(body.name),
    brand: parseOptionalBrand(body.brand),
    defaultUnit: requireDefaultUnit(body.defaultUnit),
    typicalPieceGrams: parseOptionalTypicalPieceGrams(body.typicalPieceGrams),
    ...macros,
    nutritionBasis,
    nutritionBasisGrams: parseNutritionBasisGrams(nutritionBasis, body.nutritionBasisGrams),
  }
}

export function parseProductPatch(body: unknown): ProductPatch {
  if (!isRecord(body)) {
    throw badRequest('Тело запроса должно быть объектом')
  }

  const patch: ProductPatch = {}
  if ('name' in body) {
    patch.name = requireName(body.name)
  }
  if ('brand' in body) {
    patch.brand = parseOptionalBrand(body.brand)
  }
  if ('defaultUnit' in body) {
    patch.defaultUnit = requireDefaultUnit(body.defaultUnit)
  }
  if ('typicalPieceGrams' in body) {
    patch.typicalPieceGrams = parseOptionalTypicalPieceGrams(body.typicalPieceGrams)
  }
  if ('kcal' in body) {
    patch.kcal = parseOptionalMacro(body.kcal, 'Калории')
  }
  if ('protein' in body) {
    patch.protein = parseOptionalMacro(body.protein, 'Белки')
  }
  if ('fat' in body) {
    patch.fat = parseOptionalMacro(body.fat, 'Жиры')
  }
  if ('carbs' in body) {
    patch.carbs = parseOptionalMacro(body.carbs, 'Углеводы')
  }
  if ('nutritionBasis' in body) {
    patch.nutritionBasis = parseNutritionBasis(body.nutritionBasis)
  }
  if ('nutritionBasisGrams' in body) {
    patch.nutritionBasisGrams = parsePatchBasisGrams(body.nutritionBasisGrams)
  }

  if (
    patch.name === undefined &&
    patch.brand === undefined &&
    patch.defaultUnit === undefined &&
    patch.typicalPieceGrams === undefined &&
    patch.kcal === undefined &&
    patch.protein === undefined &&
    patch.fat === undefined &&
    patch.carbs === undefined &&
    patch.nutritionBasis === undefined &&
    patch.nutritionBasisGrams === undefined
  ) {
    throw badRequest('Укажите хотя бы одно поле для обновления')
  }

  return patch
}

export function assertProductNutrition(product: {
  nutritionBasis: NutritionBasis | null
  nutritionBasisGrams: number | null
}): void {
  const basis = product.nutritionBasis ?? 'per100g'
  if (
    basis === 'perServing' &&
    (product.nutritionBasisGrams === null || !(product.nutritionBasisGrams > 0))
  ) {
    throw badRequest('Для базы perServing укажите граммы эталона')
  }
  if (basis === 'per100g' && product.nutritionBasisGrams !== null) {
    throw badRequest('Граммы эталона нужны только для базы perServing')
  }
}

function parsePatchBasisGrams(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return null
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed === '') return null
    if (!/^\d+(\.\d+)?$/.test(trimmed)) {
      throw badRequest('Граммы эталона должны быть положительным числом')
    }
    const parsed = Number(trimmed)
    if (!(parsed > 0) || !Number.isFinite(parsed)) {
      throw badRequest('Граммы эталона должны быть положительным числом')
    }
    return parsed
  }
  if (typeof value !== 'number' || !(value > 0) || !Number.isFinite(value)) {
    throw badRequest('Граммы эталона должны быть положительным числом')
  }
  return value
}

function requireName(value: unknown): string {
  if (typeof value !== 'string') {
    throw badRequest('Введите название')
  }
  const trimmed = value.trim()
  if (trimmed === '') {
    throw badRequest('Введите название')
  }
  return trimmed
}

function parseOptionalBrand(value: unknown): string | null {
  if (value === undefined || value === null) return null
  if (typeof value !== 'string') {
    throw badRequest('Бренд должен быть строкой')
  }
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

function requireDefaultUnit(value: unknown): ProductUnit {
  if (typeof value !== 'string' || !isProductUnit(value)) {
    throw badRequest('Укажите единицу: г, мл или шт')
  }
  return value
}

function parseOptionalTypicalPieceGrams(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return null
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed === '') return null
    if (!/^\d+(\.\d+)?$/.test(trimmed)) {
      throw badRequest('Вес штуки должен быть положительным числом')
    }
    const parsed = Number(trimmed)
    if (!(parsed > 0) || !Number.isFinite(parsed)) {
      throw badRequest('Вес штуки должен быть положительным числом')
    }
    return parsed
  }
  if (typeof value !== 'number' || !(value > 0) || !Number.isFinite(value)) {
    throw badRequest('Вес штуки должен быть положительным числом')
  }
  return value
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
