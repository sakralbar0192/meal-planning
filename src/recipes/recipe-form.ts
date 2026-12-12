import type { Ingredient, Recipe, Step } from './recipe.ts'

export const DEFAULT_SERVINGS = 4

export const MIN_SERVINGS = 1

export const BY_TASTE_AMOUNT = 'по вкусу'

export const UNIT_CATALOG = [
  'г',
  'кг',
  'мл',
  'л',
  'шт',
  'пучок',
  'зубчика',
  'ст. л.',
  'ч. л.',
] as const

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
  if (trimmed === '') return 'Укажите время'
  if (!/^\d+$/.test(trimmed)) return 'Введите целое число минут'
  return undefined
}

export function sanitizeMinutes(raw: string): string {
  return raw.replace(/\D/g, '')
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

export function isByTasteAmount(amount: string): boolean {
  return amount.trim().toLowerCase() === BY_TASTE_AMOUNT
}

export function ingredientQtyError(qty: string, byTaste: boolean): string | undefined {
  if (byTaste) return undefined
  if (qty.trim() === '') return 'Укажите количество'
  return undefined
}

export function ingredientUnitError(unit: string, byTaste: boolean): string | undefined {
  if (byTaste) return undefined
  if (unit.trim() === '') return 'Укажите единицу'
  return undefined
}

export function parseAmount(amount: string): AmountParts {
  const trimmed = amount.trim()
  if (trimmed === '') return { qty: '', unit: '' }
  if (isByTasteAmount(trimmed)) return { qty: '', unit: '' }
  const match = trimmed.match(/^(\d+(?:[.,]\d+)?(?:\s*[-–—]\s*\d+(?:[.,]\d+)?)?)(?:\s+(.*))?$/u)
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
  byTaste = false,
): Ingredient {
  return {
    id,
    name: name.trim(),
    amount: byTaste ? BY_TASTE_AMOUNT : formatAmount(qty, unit),
  }
}

export function filterSuggestions(query: string, items: readonly string[]): string[] {
  const trimmed = query.trim().toLowerCase()
  if (trimmed === '') return []
  return items.filter((item) => {
    const value = item.trim()
    if (value === '') return false
    return value.toLowerCase().includes(trimmed)
  })
}

export function qtySuggestions(query: string): string[] {
  const trimmed = query.trim().toLowerCase()
  if (trimmed === '') return [BY_TASTE_AMOUNT]
  if (BY_TASTE_AMOUNT.includes(trimmed)) return [BY_TASTE_AMOUNT]
  return []
}

export function uniqueIngredientNames(
  recipes: readonly Recipe[],
  draft: readonly Ingredient[] = [],
): string[] {
  const remote: string[] = []
  for (const recipe of recipes) {
    for (const ingredient of recipe.ingredients) {
      remote.push(ingredient.name)
    }
  }
  return mergeNameSuggestions(remote, draft)
}

export function mergeNameSuggestions(
  remote: readonly string[],
  draft: readonly Ingredient[] = [],
): string[] {
  const seen = new Set<string>()
  const names: string[] = []
  function add(raw: string) {
    const name = raw.trim()
    if (name === '') return
    const key = name.toLowerCase()
    if (seen.has(key)) return
    seen.add(key)
    names.push(name)
  }
  for (const name of remote) add(name)
  for (const ingredient of draft) add(ingredient.name)
  return names
}

export function uniqueUnits(
  recipes: readonly Recipe[],
  seed: readonly string[] = UNIT_CATALOG,
  draft: readonly Ingredient[] = [],
): string[] {
  const remote: string[] = []
  for (const recipe of recipes) {
    for (const ingredient of recipe.ingredients) {
      if (isByTasteAmount(ingredient.amount)) continue
      remote.push(parseAmount(ingredient.amount).unit)
    }
  }
  return mergeUnitSuggestions(remote, draft, seed)
}

export function mergeUnitSuggestions(
  remote: readonly string[],
  draft: readonly Ingredient[] = [],
  seed: readonly string[] = UNIT_CATALOG,
): string[] {
  const seen = new Set<string>()
  const units: string[] = []
  function add(raw: string) {
    const unit = raw.trim()
    if (unit === '' || isByTasteAmount(unit)) return
    const key = unit.toLowerCase()
    if (seen.has(key)) return
    seen.add(key)
    units.push(unit)
  }
  for (const unit of seed) add(unit)
  for (const unit of remote) add(unit)
  for (const ingredient of draft) {
    if (isByTasteAmount(ingredient.amount)) continue
    add(parseAmount(ingredient.amount).unit)
  }
  return units
}

export function upsertIngredient(
  ingredients: readonly Ingredient[],
  ingredient: Ingredient,
): Ingredient[] {
  const index = ingredients.findIndex((item) => item.id === ingredient.id)
  if (index === -1) return [...ingredients, ingredient]
  return ingredients.map((item, i) => (i === index ? ingredient : item))
}

export function removeIngredient(ingredients: readonly Ingredient[], id: string): Ingredient[] {
  return ingredients.filter((item) => item.id !== id)
}

export function cloneIngredients(ingredients: readonly Ingredient[]): Ingredient[] {
  return ingredients.map((ingredient) => ({ ...ingredient }))
}

export function stepTextError(text: string): string | undefined {
  if (text.trim() === '') return 'Введите шаг'
  return undefined
}

export function ingredientsError(ingredients: readonly Ingredient[]): string | undefined {
  if (ingredients.length === 0) return 'Добавьте ингредиент'
  return undefined
}

export function stepsError(steps: readonly Step[]): string | undefined {
  if (steps.length === 0) return 'Добавьте шаг'
  return undefined
}

export function buildStep(text: string, id: string): Step {
  return {
    id,
    text: text.trim(),
  }
}

export function upsertStep(steps: readonly Step[], step: Step): Step[] {
  const index = steps.findIndex((item) => item.id === step.id)
  if (index === -1) return [...steps, step]
  return steps.map((item, i) => (i === index ? step : item))
}

export function removeStep(steps: readonly Step[], id: string): Step[] {
  return steps.filter((item) => item.id !== id)
}

export function cloneSteps(steps: readonly Step[]): Step[] {
  return steps.map((step) => ({ ...step }))
}
