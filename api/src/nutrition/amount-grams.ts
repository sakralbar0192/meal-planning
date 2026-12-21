import { parseAmount } from '../recipes/recipe-amount'

export function parseAmountToGrams(amount: string): number | null {
  const parsed = parseAmount(amount)
  if (parsed.kind !== 'quantity' || !(parsed.value > 0)) return null
  const unit = parsed.unit.toLocaleLowerCase('ru-RU')
  if (unit === 'г' || unit === 'мл') return parsed.value
  if (unit === 'кг') return parsed.value * 1000
  return null
}

export function parsePieceCount(amount: string): number | null {
  const parsed = parseAmount(amount)
  if (parsed.kind !== 'quantity' || !(parsed.value > 0)) return null
  if (parsed.unit.toLocaleLowerCase('ru-RU') !== 'шт') return null
  return parsed.value
}

export function gramsFromPieceCount(count: number, typicalPieceGrams: number): number | null {
  if (!(count > 0) || !(typicalPieceGrams > 0)) return null
  const grams = count * typicalPieceGrams
  return Number.isFinite(grams) && grams > 0 ? grams : null
}
