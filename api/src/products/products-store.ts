import type { Product, ProductPatch } from './product'

export const PRODUCTS_STORE = Symbol('PRODUCTS_STORE')

export type ProductListScope = 'catalog' | 'own' | 'all'

export type ProductListQuery = {
  q: string
  scope: ProductListScope
  page: number
  pageSize: number
}

export type ProductListPage = {
  items: Product[]
  total: number
  page: number
  pageSize: number
}

export interface ProductsStore {
  list(query: ProductListQuery): Promise<ProductListPage>
  findById(id: string): Promise<Product | undefined>
  findTypicalPieceGramsByName(name: string): Promise<number | null>
  insert(product: Product): Promise<Product>
  update(id: string, patch: ProductPatch): Promise<Product | undefined>
  remove(id: string): Promise<boolean>
}
