import { badRequest } from '../common/api-error'
import type { RecipeListQuery } from './recipes-store'

const DEFAULT_PAGE = 1
const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 100

export function parseRecipeListQuery(raw: Record<string, string | undefined>): RecipeListQuery {
  const q = (raw.q ?? '').trim()
  const page = parsePositiveInt(raw.page, DEFAULT_PAGE, 'page')
  const pageSize = parsePositiveInt(raw.pageSize, DEFAULT_PAGE_SIZE, 'pageSize')
  if (pageSize > MAX_PAGE_SIZE) {
    throw badRequest(`pageSize не больше ${MAX_PAGE_SIZE}`)
  }
  return { q, page, pageSize }
}

function parsePositiveInt(raw: string | undefined, fallback: number, field: string): number {
  if (raw === undefined || raw.trim() === '') return fallback
  if (!/^\d+$/.test(raw.trim())) {
    throw badRequest(`${field} должно быть целым числом`)
  }
  const value = Number(raw)
  if (value < 1) {
    throw badRequest(`${field} должно быть не меньше 1`)
  }
  return value
}
