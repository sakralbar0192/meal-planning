import type { MealSlot } from '../meal-plan/meal-plan.ts'
import type { ShoppingList, ShoppingListItem } from './shopping-list.ts'

export class ShoppingListApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ShoppingListApiError'
    this.status = status
    this.code = code
  }
}

const NETWORK_ERROR = 'Не удалось связаться с сервером. Попробуйте ещё раз.'

export function getShoppingList(
  from: string,
  to: string,
  fromSlot: MealSlot,
  toSlot: MealSlot,
): Promise<ShoppingList> {
  const search = new URLSearchParams({ from, to, fromSlot, toSlot })
  return requestJson<ShoppingList>(`/shopping-list?${search.toString()}`)
}

export function patchShoppingListItem(
  id: string,
  from: string,
  to: string,
  fromSlot: MealSlot,
  toSlot: MealSlot,
  checked: boolean,
): Promise<ShoppingListItem> {
  const search = new URLSearchParams({ from, to, fromSlot, toSlot })
  return requestJson<ShoppingListItem>(
    `/shopping-list/items/${encodeURIComponent(id)}?${search.toString()}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ checked }),
    },
  )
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
    throw new ShoppingListApiError(0, 'NETWORK_ERROR', NETWORK_ERROR)
  }
}

async function errorFromResponse(response: Response): Promise<ShoppingListApiError> {
  try {
    const body = (await response.json()) as { code?: unknown; message?: unknown }
    const code = typeof body.code === 'string' ? body.code : 'HTTP_ERROR'
    const message =
      typeof body.message === 'string' && body.message.trim() !== ''
        ? body.message
        : `Ошибка сервера (${response.status})`
    return new ShoppingListApiError(response.status, code, message)
  } catch {
    return new ShoppingListApiError(
      response.status,
      'HTTP_ERROR',
      `Ошибка сервера (${response.status})`,
    )
  }
}
