import { badRequest } from '../common/api-error'
import type { ProductListQuery, ProductListScope } from './products-store'

const DEFAULT_PAGE = 1
const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 100
const SCOPES: readonly ProductListScope[] = ['catalog', 'own', 'all']

export function parseProductListQuery(raw: Record<string, string | undefined>): ProductListQuery {
  const q = (raw.q ?? '').trim()
  const scope = parseScope(raw.scope)
  const page = parsePositiveInt(raw.page, DEFAULT_PAGE, 'page')
  const pageSize = parsePositiveInt(raw.pageSize, DEFAULT_PAGE_SIZE, 'pageSize')
  if (pageSize > MAX_PAGE_SIZE) {
    throw badRequest(`pageSize не больше ${MAX_PAGE_SIZE}`)
  }
  return { q, scope, page, pageSize }
}

function parseScope(raw: string | undefined): ProductListScope {
  if (raw === undefined || raw.trim() === '') return 'all'
  const value = raw.trim()
  if ((SCOPES as readonly string[]).includes(value)) {
    return value as ProductListScope
  }
  throw badRequest('scope должен быть catalog, own или all')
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
