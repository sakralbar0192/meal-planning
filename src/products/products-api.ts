import type {
  Product,
  ProductDraft,
  ProductListPage,
  ProductListParams,
  ProductPatch,
} from './product.ts'

export class ProductsApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ProductsApiError'
    this.status = status
    this.code = code
  }
}

const NETWORK_ERROR = 'Не удалось связаться с сервером. Попробуйте ещё раз.'

export function getProduct(id: string): Promise<Product> {
  return requestJson<Product>(`/products/${encodeURIComponent(id)}`)
}

export async function listProducts(params: ProductListParams = {}): Promise<ProductListPage> {
  const search = new URLSearchParams()
  if (params.q !== undefined && params.q.trim() !== '') search.set('q', params.q.trim())
  if (params.scope !== undefined) search.set('scope', params.scope)
  if (params.page !== undefined) search.set('page', String(params.page))
  if (params.pageSize !== undefined) search.set('pageSize', String(params.pageSize))
  const query = search.toString()
  return requestJson<ProductListPage>(`/products${query ? `?${query}` : ''}`)
}

export function createProduct(draft: ProductDraft): Promise<Product> {
  return requestJson<Product>('/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draft),
  })
}

export function updateProduct(id: string, patch: ProductPatch): Promise<Product> {
  return requestJson<Product>(`/products/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  })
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
    throw new ProductsApiError(0, 'NETWORK_ERROR', NETWORK_ERROR)
  }
}

async function errorFromResponse(response: Response): Promise<ProductsApiError> {
  try {
    const body = (await response.json()) as { code?: unknown; message?: unknown }
    const code = typeof body.code === 'string' ? body.code : 'HTTP_ERROR'
    const message =
      typeof body.message === 'string' && body.message.trim() !== ''
        ? body.message
        : `Ошибка сервера (${response.status})`
    return new ProductsApiError(response.status, code, message)
  } catch {
    return new ProductsApiError(
      response.status,
      'HTTP_ERROR',
      `Ошибка сервера (${response.status})`,
    )
  }
}
