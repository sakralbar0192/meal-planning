import type {
  MealPlanEntry,
  MealPlanEntryDraft,
  MealPlanEntryPatch,
  MealPlanMoveDraft,
} from './meal-plan.ts'

export class MealPlanApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'MealPlanApiError'
    this.status = status
    this.code = code
  }
}

const NETWORK_ERROR = 'Не удалось связаться с сервером. Попробуйте ещё раз.'

export function listMealPlan(from: string, to: string): Promise<MealPlanEntry[]> {
  const search = new URLSearchParams({ from, to })
  return requestJson<MealPlanEntry[]>(`/meal-plan?${search.toString()}`)
}

export function createMealPlanEntry(draft: MealPlanEntryDraft): Promise<MealPlanEntry> {
  return requestJson<MealPlanEntry>('/meal-plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draft),
  })
}

export function patchMealPlanEntry(id: string, draft: MealPlanMoveDraft): Promise<MealPlanEntry> {
  return requestJson<MealPlanEntry>(`/meal-plan/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draft),
  })
}

export function patchMealPlanEntryFields(
  id: string,
  patch: MealPlanEntryPatch,
): Promise<MealPlanEntry> {
  return requestJson<MealPlanEntry>(`/meal-plan/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  })
}

export async function deleteMealPlanEntry(id: string): Promise<void> {
  const response = await request(`/meal-plan/${encodeURIComponent(id)}`, { method: 'DELETE' })
  if (response.status === 204) return
  throw await errorFromResponse(response)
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
    throw new MealPlanApiError(0, 'NETWORK_ERROR', NETWORK_ERROR)
  }
}

async function errorFromResponse(response: Response): Promise<MealPlanApiError> {
  try {
    const body = (await response.json()) as { code?: unknown; message?: unknown }
    const code = typeof body.code === 'string' ? body.code : 'HTTP_ERROR'
    const message =
      typeof body.message === 'string' && body.message.trim() !== ''
        ? body.message
        : `Ошибка сервера (${response.status})`
    return new MealPlanApiError(response.status, code, message)
  } catch {
    return new MealPlanApiError(
      response.status,
      'HTTP_ERROR',
      `Ошибка сервера (${response.status})`,
    )
  }
}
