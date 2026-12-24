import { Inject, Injectable } from '@nestjs/common'
import { forbidden, notFound } from '../common/api-error'
import { applyProductPatch, createProduct, type Product } from './product'
import { parseProductListQuery } from './product-list-query'
import { assertProductNutrition, parseProductDraft, parseProductPatch } from './product-validation'
import { PRODUCTS_STORE, type ProductListPage, type ProductsStore } from './products-store'

@Injectable()
export class ProductsService {
  constructor(@Inject(PRODUCTS_STORE) private readonly store: ProductsStore) {}

  list(raw: Record<string, string | undefined>): Promise<ProductListPage> {
    return this.store.list(parseProductListQuery(raw))
  }

  async get(id: string): Promise<Product> {
    const product = await this.store.findById(id)
    if (!product) {
      throw notFound('Продукт не найден')
    }
    return product
  }

  async create(body: unknown): Promise<Product> {
    const draft = parseProductDraft(body)
    const id = crypto.randomUUID()
    return this.store.insert(createProduct(draft, id))
  }

  async update(id: string, body: unknown): Promise<Product> {
    const existing = await this.requireOwnProduct(id)
    const patch = parseProductPatch(body)
    const next = applyProductPatch(existing, patch)
    assertProductNutrition(next)
    const saved = await this.store.update(existing.id, {
      ...patch,
      nutritionBasis: next.nutritionBasis ?? undefined,
      nutritionBasisGrams: next.nutritionBasisGrams,
      nutritionSource: next.nutritionSource,
      kcal: next.kcal,
      protein: next.protein,
      fat: next.fat,
      carbs: next.carbs,
    })
    if (!saved) {
      throw notFound('Продукт не найден')
    }
    return saved
  }

  async remove(id: string): Promise<void> {
    await this.requireOwnProduct(id)
    if (!(await this.store.remove(id))) {
      throw notFound('Продукт не найден')
    }
  }

  private async requireOwnProduct(id: string): Promise<Product> {
    const product = await this.store.findById(id)
    if (!product) {
      throw notFound('Продукт не найден')
    }
    if (product.owner === 'system') {
      throw forbidden('Системный каталог нельзя изменять или удалять')
    }
    return product
  }
}
