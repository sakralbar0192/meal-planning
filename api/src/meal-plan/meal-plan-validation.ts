import { badRequest } from '../common/api-error'
import {
  isMealPlanEntryRole,
  isMealSlot,
  isProductUnit,
  isServingMode,
  type MealPlanEntryDraft,
  type MealPlanEntryPatch,
  type MealPlanEntryRole,
  type MealPlanMoveDraft,
  type MealPlanProductEntryDraft,
  type MealPlanRecipeEntryDraft,
  type MealSlot,
  type ProductUnit,
} from './meal-plan'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export function parseDateParam(value: unknown, label: string): string {
  if (typeof value !== 'string' || !DATE_RE.test(value.trim())) {
    throw badRequest(`Укажите ${label} в формате ГГГГ-ММ-ДД`)
  }
  const trimmed = value.trim()
  if (!isValidCalendarDate(trimmed)) {
    throw badRequest(`Некорректная дата ${label}`)
  }
  return trimmed
}

export function parseRangeQuery(raw: { from?: string; to?: string }): { from: string; to: string } {
  const from = parseDateParam(raw.from, 'начало периода')
  const to = parseDateParam(raw.to, 'конец периода')
  if (from > to) {
    throw badRequest('Начало периода не может быть позже конца')
  }
  return { from, to }
}

export function parseMealPlanDraft(body: unknown, today = new Date()): MealPlanEntryDraft {
  if (!isRecord(body)) {
    throw badRequest('Тело запроса должно быть объектом')
  }
  const date = parseDateParam(body.date, 'дату')
  if (isPastCalendarDate(date, today)) {
    throw badRequest('Нельзя добавить блюдо на прошедшую дату')
  }
  const slot = parseSlot(body.slot)

  if (body.kind === 'product') {
    return parseProductDraft(body, date, slot)
  }

  if (body.kind !== undefined && body.kind !== 'recipe') {
    throw badRequest('Укажите kind: recipe или product')
  }

  if (
    body.kind === undefined &&
    hasNonEmptyString(body.productId) &&
    !hasNonEmptyString(body.recipeId)
  ) {
    throw badRequest('Для продукта укажите kind: product')
  }

  return parseRecipeDraft(body, date, slot)
}

export function parseMealPlanMove(body: unknown, today = new Date()): MealPlanMoveDraft {
  if (!isRecord(body)) {
    throw badRequest('Тело запроса должно быть объектом')
  }
  const date = parseDateParam(body.date, 'дату')
  if (isPastCalendarDate(date, today)) {
    throw badRequest('Нельзя перенести блюдо на прошедшую дату')
  }
  const slot = parseSlot(body.slot)
  if (!Object.prototype.hasOwnProperty.call(body, 'position')) {
    return { date, slot }
  }
  if (typeof body.position !== 'number' || !Number.isInteger(body.position) || body.position < 0) {
    throw badRequest('Укажите позицию целым числом от 0')
  }
  return { date, slot, position: body.position }
}

export function parseMealPlanEntryPatch(body: unknown): MealPlanEntryPatch {
  if (!isRecord(body)) {
    throw badRequest('Тело запроса должно быть объектом')
  }

  const patch: MealPlanEntryPatch = {}
  if ('role' in body) {
    patch.role = parseRole(body.role)
  }
  if ('quantity' in body) {
    patch.quantity = parseQuantity(body.quantity)
  }
  if ('servingMode' in body) {
    patch.servingMode = parseServingMode(body.servingMode)
  }
  if ('portions' in body) {
    patch.portions = parsePortions(body.portions)
  }
  if ('eaterMemberIds' in body) {
    patch.eaterMemberIds = parseEaterMemberIds(body.eaterMemberIds)
  }

  if (
    patch.role === undefined &&
    patch.quantity === undefined &&
    patch.servingMode === undefined &&
    patch.portions === undefined &&
    patch.eaterMemberIds === undefined
  ) {
    throw badRequest('Укажите role, quantity или режим порций')
  }

  return patch
}

export function isPastCalendarDate(iso: string, today = new Date()): boolean {
  const todayIso = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')
  return iso < todayIso
}

function parseRecipeDraft(
  body: Record<string, unknown>,
  date: string,
  slot: MealSlot,
): MealPlanRecipeEntryDraft {
  if (hasNonEmptyString(body.productId)) {
    throw badRequest('Для рецепта не указывайте productId')
  }
  if ('role' in body && body.role !== undefined) {
    throw badRequest('Роль задаётся только для продукта')
  }
  if ('quantity' in body && body.quantity !== undefined) {
    throw badRequest('Количество задаётся только для продукта')
  }
  if ('unit' in body && body.unit !== undefined && body.unit !== null && body.unit !== '') {
    throw badRequest('Единица задаётся только для продукта')
  }

  const draft: MealPlanRecipeEntryDraft = {
    date,
    slot,
    recipeId: parseRecipeId(body.recipeId),
  }
  if (body.kind === 'recipe') {
    draft.kind = 'recipe'
  }
  return draft
}

function parseProductDraft(
  body: Record<string, unknown>,
  date: string,
  slot: MealSlot,
): MealPlanProductEntryDraft {
  if (hasNonEmptyString(body.recipeId)) {
    throw badRequest('Для продукта не указывайте recipeId')
  }

  const draft: MealPlanProductEntryDraft = {
    date,
    slot,
    kind: 'product',
    productId: parseProductId(body.productId),
    quantity: parseQuantity(body.quantity),
  }

  const unit = parseOptionalUnit(body.unit)
  if (unit !== undefined) {
    draft.unit = unit
  }

  if ('role' in body && body.role !== undefined) {
    draft.role = parseRole(body.role)
  }

  return draft
}

function parseSlot(value: unknown): MealSlot {
  if (typeof value !== 'string' || value.trim() === '') {
    throw badRequest('Укажите приём пищи')
  }
  const slot = value.trim()
  if (!isMealSlot(slot)) {
    throw badRequest('Неизвестный приём пищи')
  }
  return slot
}

function parseRecipeId(value: unknown): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw badRequest('Укажите рецепт')
  }
  return value.trim()
}

function parseProductId(value: unknown): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw badRequest('Укажите продукт')
  }
  return value.trim()
}

function parseQuantity(value: unknown): number {
  if (typeof value !== 'number' || !(value > 0) || !Number.isFinite(value)) {
    throw badRequest('Количество должно быть положительным числом')
  }
  return value
}

function parseOptionalUnit(value: unknown): ProductUnit | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined
  }
  if (typeof value !== 'string' || !isProductUnit(value)) {
    throw badRequest('Укажите единицу: г, мл или шт')
  }
  return value
}

function parseServingMode(value: unknown): 'portions' | 'eaters' {
  if (typeof value !== 'string' || !isServingMode(value)) {
    throw badRequest('Укажите servingMode: portions или eaters')
  }
  return value
}

function parsePortions(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw badRequest('Порции должны быть целым числом не меньше 1')
  }
  return value
}

function parseEaterMemberIds(value: unknown): string[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw badRequest('Укажите eaterMemberIds')
  }
  const ids: string[] = []
  const seen = new Set<string>()
  for (const item of value) {
    if (typeof item !== 'string' || item.trim() === '') {
      throw badRequest('Укажите eaterMemberIds')
    }
    const id = item.trim()
    if (seen.has(id)) {
      throw badRequest('Едоки не должны повторяться')
    }
    seen.add(id)
    ids.push(id)
  }
  return ids
}

function parseRole(value: unknown): MealPlanEntryRole {
  if (typeof value !== 'string' || !isMealPlanEntryRole(value)) {
    throw badRequest('Укажите роль: main или side')
  }
  return value
}

function hasNonEmptyString(value: unknown): boolean {
  return typeof value === 'string' && value.trim() !== ''
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isValidCalendarDate(iso: string): boolean {
  const [yearText, monthText, dayText] = iso.split('-')
  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false
  }
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  )
}
