import { reactive } from 'vue'
import type { Product, ProductDraft, ProductListScope, ProductPatch } from './product.ts'
import {
  createProduct as createProductRequest,
  listProducts,
  updateProduct as updateProductRequest,
} from './products-api.ts'

export const DEFAULT_PRODUCT_PAGE_SIZE = 20

type ProductCollectionState = {
  items: Product[]
  total: number
  page: number
  pageSize: number
  q: string
  scope: ProductListScope
  loading: boolean
  error: string
}

export const productCollection = reactive<ProductCollectionState>({
  items: [],
  total: 0,
  page: 1,
  pageSize: DEFAULT_PRODUCT_PAGE_SIZE,
  q: '',
  scope: 'all',
  loading: false,
  error: '',
})

let loadSequence = 0

export async function loadProducts(
  options: {
    q?: string
    scope?: ProductListScope
    page?: number
    pageSize?: number
  } = {},
): Promise<void> {
  const q = options.q ?? productCollection.q
  const scope = options.scope ?? productCollection.scope
  const page = options.page ?? productCollection.page
  const pageSize = options.pageSize ?? productCollection.pageSize
  const sequence = ++loadSequence
  productCollection.loading = true
  productCollection.error = ''
  try {
    const result = await listProducts({ q, scope, page, pageSize })
    if (sequence !== loadSequence) return
    if (result.items.length === 0 && result.total > 0 && result.page > 1) {
      const lastPage = Math.max(1, Math.ceil(result.total / result.pageSize))
      await loadProducts({ q, scope, page: lastPage, pageSize })
      return
    }
    productCollection.items.splice(0, productCollection.items.length, ...result.items)
    productCollection.total = result.total
    productCollection.page = result.page
    productCollection.pageSize = result.pageSize
    productCollection.q = q
    productCollection.scope = scope
  } catch (error) {
    if (sequence !== loadSequence) return
    productCollection.error = errorMessage(error)
    throw error
  } finally {
    if (sequence === loadSequence) productCollection.loading = false
  }
}

export async function addProduct(draft: ProductDraft): Promise<Product> {
  const created = await createProductRequest(draft)
  await loadProducts({ page: 1 }).catch(() => undefined)
  return created
}

export async function saveProduct(id: string, patch: ProductPatch): Promise<Product> {
  const saved = await updateProductRequest(id, patch)
  await loadProducts({ page: 1 }).catch(() => undefined)
  return saved
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim() !== '') return error.message
  return 'Не удалось загрузить продукты'
}
