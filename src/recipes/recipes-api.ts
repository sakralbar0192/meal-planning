import type { Recipe, RecipeDraft } from './recipe.ts'

export type RecipeListPage = {
  items: Recipe[]
  total: number
  page: number
  pageSize: number
}

export type RecipeListParams = {
  q?: string
  page?: number
  pageSize?: number
}

export class RecipesApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'RecipesApiError'
    this.status = status
    this.code = code
  }
}

const NETWORK_ERROR = 'Не удалось связаться с сервером. Попробуйте ещё раз.'

export async function listRecipes(params: RecipeListParams = {}): Promise<RecipeListPage> {
  const search = new URLSearchParams()
  if (params.q !== undefined && params.q.trim() !== '') search.set('q', params.q.trim())
  if (params.page !== undefined) search.set('page', String(params.page))
  if (params.pageSize !== undefined) search.set('pageSize', String(params.pageSize))
  const query = search.toString()
  return requestJson<RecipeListPage>(`/recipes${query ? `?${query}` : ''}`)
}

export function getRecipe(id: string): Promise<Recipe> {
  return requestJson<Recipe>(`/recipes/${encodeURIComponent(id)}`)
}

export function createRecipe(draft: RecipeDraft): Promise<Recipe> {
  return requestJson<Recipe>('/recipes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draft),
  })
}

export function updateRecipe(id: string, draft: RecipeDraft): Promise<Recipe> {
  return requestJson<Recipe>(`/recipes/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draft),
  })
}

export async function deleteRecipe(id: string): Promise<void> {
  const response = await request(`/recipes/${encodeURIComponent(id)}`, { method: 'DELETE' })
  if (response.status === 204) return
  throw await errorFromResponse(response)
}

export function listIngredientNames(): Promise<string[]> {
  return requestJson<string[]>('/recipes/ingredient-names')
}

export function listUnits(): Promise<string[]> {
  return requestJson<string[]>('/recipes/units')
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await request(path, init)
  if (!response.ok) throw await errorFromResponse(response)
  return (await response.json()) as T
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(path, init)
  } catch {
    throw new RecipesApiError(0, 'NETWORK_ERROR', NETWORK_ERROR)
  }
}

async function errorFromResponse(response: Response): Promise<RecipesApiError> {
  try {
    const body = (await response.json()) as { code?: unknown; message?: unknown }
    const code = typeof body.code === 'string' ? body.code : 'HTTP_ERROR'
    const message =
      typeof body.message === 'string' && body.message.trim() !== ''
        ? body.message
        : `Ошибка сервера (${response.status})`
    return new RecipesApiError(response.status, code, message)
  } catch {
    return new RecipesApiError(response.status, 'HTTP_ERROR', `Ошибка сервера (${response.status})`)
  }
}
