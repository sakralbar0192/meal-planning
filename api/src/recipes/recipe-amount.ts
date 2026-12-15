import { DEFAULT_INGREDIENT_CATEGORY } from '../ingredient-ai/ingredient-categories'

const BY_TASTE_AMOUNT = 'по вкусу'

export function isByTasteAmount(amount: string): boolean {
  return amount.trim().toLowerCase() === BY_TASTE_AMOUNT
}

export function extractUnit(amount: string): string {
  const trimmed = amount.trim()
  if (trimmed === '' || isByTasteAmount(trimmed)) return ''
  const match = trimmed.match(/^(\d+(?:[.,]\d+)?(?:\s*[-–—]\s*\d+(?:[.,]\d+)?)?)(?:\s+(.*))?$/u)
  if (!match) return trimmed
  return (match[2] ?? '').trim()
}

export function normalizeIngredientName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru-RU')
}

export type ParsedAmount =
  | { kind: 'by-taste' }
  | { kind: 'quantity'; value: number; unit: string }
  | { kind: 'raw'; text: string }

export function parseAmount(amount: string): ParsedAmount {
  const trimmed = amount.trim()
  if (trimmed === '' || isByTasteAmount(trimmed)) return { kind: 'by-taste' }
  const match = trimmed.match(/^(\d+(?:[.,]\d+)?)(?:\s+(.*))?$/u)
  if (!match) return { kind: 'raw', text: trimmed }
  const value = Number(match[1]!.replace(',', '.'))
  if (!Number.isFinite(value)) return { kind: 'raw', text: trimmed }
  return { kind: 'quantity', value, unit: (match[2] ?? '').trim() }
}

export function formatQuantityAmount(value: number, unit: string): string {
  const rounded = Math.round(value * 1000) / 1000
  const text = Number.isInteger(rounded)
    ? String(rounded)
    : String(rounded).replace(/(\.\d*?[1-9])0+$|\.0+$/, '$1')
  return unit === '' ? text : `${text} ${unit}`
}

export function aggregationSourceKey(name: string, amount: string): string {
  const normalized = normalizeIngredientName(name)
  const parsed = parseAmount(amount)
  if (parsed.kind === 'by-taste') return `${normalized}|by-taste`
  if (parsed.kind === 'quantity') return `${normalized}|qty:${parsed.unit}`
  return `${normalized}|raw:${parsed.text.toLocaleLowerCase('ru-RU')}`
}

export function aggregatedItemId(sourceKey: string): string {
  return `agg:${sourceKey}`
}

export function sourceKeyFromAggregatedId(id: string): string | null {
  if (!id.startsWith('agg:')) return null
  return id.slice('agg:'.length)
}

export type IngredientInput = {
  name: string
  amount: string
  category?: string
}

export type AggregatedIngredient = {
  sourceKey: string
  name: string
  amount: string
  category: string
}

export function aggregateIngredients(inputs: readonly IngredientInput[]): AggregatedIngredient[] {
  type Bucket = {
    sourceKey: string
    displayName: string
    category: string
    parsed: ParsedAmount
    sum: number
  }
  const buckets = new Map<string, Bucket>()

  for (const input of inputs) {
    const name = input.name.trim().replace(/\s+/g, ' ')
    if (name === '') continue
    const amount = input.amount.trim()
    const category =
      (input.category ?? DEFAULT_INGREDIENT_CATEGORY).trim() || DEFAULT_INGREDIENT_CATEGORY
    const sourceKey = aggregationSourceKey(name, amount)
    const parsed = parseAmount(amount)
    const existing = buckets.get(sourceKey)
    if (!existing) {
      buckets.set(sourceKey, {
        sourceKey,
        displayName: name,
        category,
        parsed,
        sum: parsed.kind === 'quantity' ? parsed.value : 0,
      })
      continue
    }
    if (parsed.kind === 'quantity' && existing.parsed.kind === 'quantity') {
      existing.sum += parsed.value
    }
  }

  return Array.from(buckets.values())
    .map((bucket) => {
      let amount: string
      if (bucket.parsed.kind === 'quantity') {
        amount = formatQuantityAmount(bucket.sum, bucket.parsed.unit)
      } else if (bucket.parsed.kind === 'by-taste') {
        amount = BY_TASTE_AMOUNT
      } else {
        amount = bucket.parsed.text
      }
      return {
        sourceKey: bucket.sourceKey,
        name: bucket.displayName,
        amount,
        category: bucket.category,
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'))
}
