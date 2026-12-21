import { badRequest } from '../common/api-error'
import { DEFAULT_INGREDIENT_CATEGORY } from '../ingredient-ai/ingredient-categories'
import { manualSourceIfMacros } from '../nutrition/nutrition'
import { parseOptionalAmountGrams, parseOptionalMacro } from '../nutrition/nutrition-parse'
import type { Ingredient, RecipeDraft, Step } from './recipe'

const MIN_SERVINGS = 1

export function parseRecipeDraft(body: unknown): RecipeDraft {
  if (!isRecord(body)) {
    throw badRequest('Тело запроса должно быть объектом')
  }

  const title = requireString(body.title, 'Введите название')
  const description = optionalString(body.description)
  const minutes = requireMinutes(body.minutes)
  const servings = requireServings(body.servings)
  const ingredients = requireIngredients(body.ingredients)
  const steps = requireSteps(body.steps)

  return {
    title,
    description,
    minutes,
    servings,
    ingredients,
    steps,
  }
}

function requireString(value: unknown, emptyMessage: string): string {
  if (typeof value !== 'string') {
    throw badRequest(emptyMessage)
  }
  const trimmed = value.trim()
  if (trimmed === '') {
    throw badRequest(emptyMessage)
  }
  return trimmed
}

function optionalString(value: unknown): string {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') {
    throw badRequest('Описание должно быть строкой')
  }
  return value.trim()
}

function requireMinutes(value: unknown): number {
  if (value === undefined || value === null || value === '') {
    throw badRequest('Укажите время')
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed === '') throw badRequest('Укажите время')
    if (!/^\d+$/.test(trimmed)) throw badRequest('Введите целое число минут')
    return Number(trimmed)
  }
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw badRequest('Введите целое число минут')
  }
  return value
}

function requireServings(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < MIN_SERVINGS) {
    throw badRequest('Укажите число порций')
  }
  return value
}

function requireIngredients(value: unknown): Ingredient[] {
  if (!Array.isArray(value)) {
    throw badRequest('Добавьте ингредиент')
  }
  if (value.length === 0) {
    throw badRequest('Добавьте ингредиент')
  }
  const ingredients = value.map((item, index) => parseIngredient(item, index))
  assertUniqueIds(
    ingredients.map((ingredient) => ingredient.id),
    'Идентификаторы ингредиентов должны быть уникальны',
  )
  return ingredients
}

function parseIngredient(value: unknown, index: number): Ingredient {
  if (!isRecord(value)) {
    throw badRequest(`Ингредиент ${index + 1}: неверный формат`)
  }
  const name = requireString(value.name, 'Введите ингредиент')
  const amount = requireString(value.amount, 'Укажите количество')
  const id = optionalId(value.id)
  const ingredient: Ingredient = {
    id,
    name,
    amount,
    category: DEFAULT_INGREDIENT_CATEGORY,
  }
  // category / ai metadata задаёт сервер при enrichment; клиентское значение игнорируем
  const macrosProvided = 'kcal' in value || 'protein' in value || 'fat' in value || 'carbs' in value
  if (macrosProvided) {
    ingredient.kcal = 'kcal' in value ? parseOptionalMacro(value.kcal, 'Калории') : null
    ingredient.protein = 'protein' in value ? parseOptionalMacro(value.protein, 'Белки') : null
    ingredient.fat = 'fat' in value ? parseOptionalMacro(value.fat, 'Жиры') : null
    ingredient.carbs = 'carbs' in value ? parseOptionalMacro(value.carbs, 'Углеводы') : null
    ingredient.nutritionSource = manualSourceIfMacros({
      kcal: ingredient.kcal,
      protein: ingredient.protein,
      fat: ingredient.fat,
      carbs: ingredient.carbs,
    })
  }
  if ('amountGrams' in value) {
    ingredient.amountGrams = parseOptionalAmountGrams(value.amountGrams)
  }
  return ingredient
}

function requireSteps(value: unknown): Step[] {
  if (!Array.isArray(value)) {
    throw badRequest('Добавьте шаг')
  }
  if (value.length === 0) {
    throw badRequest('Добавьте шаг')
  }
  const steps = value.map((item, index) => parseStep(item, index))
  assertUniqueIds(
    steps.map((step) => step.id),
    'Идентификаторы шагов должны быть уникальны',
  )
  return steps
}

function assertUniqueIds(ids: readonly string[], message: string): void {
  const seen = new Set<string>()
  for (const id of ids) {
    if (seen.has(id)) throw badRequest(message)
    seen.add(id)
  }
}

function parseStep(value: unknown, index: number): Step {
  if (!isRecord(value)) {
    throw badRequest(`Шаг ${index + 1}: неверный формат`)
  }
  const text = requireString(value.text, 'Введите шаг')
  const id = optionalId(value.id)
  return { id, text }
}

function optionalId(value: unknown): string {
  if (value === undefined || value === null || value === '') {
    return crypto.randomUUID()
  }
  if (typeof value !== 'string' || value.trim() === '') {
    throw badRequest('Идентификатор должен быть непустой строкой')
  }
  return value.trim()
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
