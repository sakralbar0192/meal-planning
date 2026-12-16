import { badRequest } from '../common/api-error'
import {
  isMealSlot,
  type MealPlanMoveDraft,
  type MealPlanRecipeEntryDraft,
  type MealSlot,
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

export function parseMealPlanDraft(body: unknown, today = new Date()): MealPlanRecipeEntryDraft {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Тело запроса должно быть объектом')
  }
  const record = body as Record<string, unknown>
  const date = parseDateParam(record.date, 'дату')
  if (isPastCalendarDate(date, today)) {
    throw badRequest('Нельзя добавить блюдо на прошедшую дату')
  }
  const slot = parseSlot(record.slot)
  const recipeId = parseRecipeId(record.recipeId)
  return { date, slot, recipeId }
}

export function parseMealPlanMove(body: unknown, today = new Date()): MealPlanMoveDraft {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Тело запроса должно быть объектом')
  }
  const record = body as Record<string, unknown>
  const date = parseDateParam(record.date, 'дату')
  if (isPastCalendarDate(date, today)) {
    throw badRequest('Нельзя перенести блюдо на прошедшую дату')
  }
  const slot = parseSlot(record.slot)
  if (!Object.prototype.hasOwnProperty.call(record, 'position')) {
    return { date, slot }
  }
  if (
    typeof record.position !== 'number' ||
    !Number.isInteger(record.position) ||
    record.position < 0
  ) {
    throw badRequest('Укажите позицию целым числом от 0')
  }
  return { date, slot, position: record.position }
}

export function isPastCalendarDate(iso: string, today = new Date()): boolean {
  const todayIso = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')
  return iso < todayIso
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
