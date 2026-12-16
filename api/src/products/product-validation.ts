import { badRequest } from '../common/api-error'
import { isProductUnit, type ProductUnit } from '../meal-plan/meal-plan'
import type { ProductDraft, ProductPatch } from './product'

export function parseProductDraft(body: unknown): ProductDraft {
  if (!isRecord(body)) {
    throw badRequest('Тело запроса должно быть объектом')
  }

  return {
    name: requireName(body.name),
    brand: parseOptionalBrand(body.brand),
    defaultUnit: requireDefaultUnit(body.defaultUnit),
    typicalPieceGrams: parseOptionalTypicalPieceGrams(body.typicalPieceGrams),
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

  if (
    patch.name === undefined &&
    patch.brand === undefined &&
    patch.defaultUnit === undefined &&
    patch.typicalPieceGrams === undefined
  ) {
    throw badRequest('Укажите хотя бы одно поле для обновления')
  }

  return patch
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
