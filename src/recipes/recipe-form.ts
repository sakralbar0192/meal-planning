import type { Ingredient } from './recipe.ts'

export const DEFAULT_SERVINGS = 4

export const MIN_SERVINGS = 1

export type AmountParts = {
  qty: string
  unit: string
}

export function titleError(title: string): string | undefined {
  if (title.trim() === '') return 'Введите название'
  return undefined
}

export function minutesError(raw: string): string | undefined {
  const trimmed = raw.trim()
  if (trimmed === '') return undefined
  if (!/^\d+$/.test(trimmed)) return 'Введите целое число минут'
  return undefined
}

export function stepServings(value: number, delta: number): number {
  return Math.max(MIN_SERVINGS, value + delta)
}

export function parseMinutes(raw: string): number {
  const trimmed = raw.trim()
  if (trimmed === '') return 0
  return Number(trimmed)
}

export function ingredientNameError(name: string): string | undefined {
  if (name.trim() === '') return 'Введите ингредиент'
  return undefined
}

export function parseAmount(amount: string): AmountParts {
  const trimmed = amount.trim()
  if (trimmed === '') return { qty: '', unit: '' }
  const match = trimmed.match(
    /^(\d+(?:[.,]\d+)?(?:\s*[-–—]\s*\d+(?:[.,]\d+)?)?)(?:\s+(.*))?$/u,
  )
  if (!match) return { qty: '', unit: trimmed }
  return { qty: match[1], unit: (match[2] ?? '').trim() }
}

export function formatAmount(qty: string, unit: string): string {
  const q = qty.trim()
  const u = unit.trim()
  if (q !== '' && u !== '') return `${q} ${u}`
  return q || u
}

export function buildIngredient(
  name: string,
  qty: string,
  unit: string,
  id: string,
): Ingredient {
  return {
    id,
    name: name.trim(),
    amount: formatAmount(qty, unit),
  }
}

export function upsertIngredient(
  ingredients: readonly Ingredient[],
  ingredient: Ingredient,
): Ingredient[] {
  const index = ingredients.findIndex((item) => item.id === ingredient.id)
  if (index === -1) return [...ingredients, ingredient]
  return ingredients.map((item, i) => (i === index ? ingredient : item))
}

export function removeIngredient(
  ingredients: readonly Ingredient[],
  id: string,
): Ingredient[] {
  return ingredients.filter((item) => item.id !== id)
}

export function cloneIngredients(ingredients: readonly Ingredient[]): Ingredient[] {
  return ingredients.map((ingredient) => ({ ...ingredient }))
}
