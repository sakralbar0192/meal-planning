import { Inject, Injectable } from '@nestjs/common'
import { forbidden, notFound } from '../common/api-error'
import { NutritionAutofillService } from '../nutrition/nutrition-autofill'
import { applyProductPatch, createProduct, type Product } from './product'
import { parseProductListQuery } from './product-list-query'
import { assertProductNutrition, parseProductDraft, parseProductPatch } from './product-validation'
import { PRODUCTS_STORE, type ProductListPage, type ProductsStore } from './products-store'

@Injectable()
export class ProductsService {
  constructor(
    @Inject(PRODUCTS_STORE) private readonly store: ProductsStore,
    private readonly autofill: NutritionAutofillService,
  ) {}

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
    const product = await this.autofill.fillProduct(createProduct(draft, id))
    return this.store.insert(product)
  }

  async update(id: string, body: unknown): Promise<Product> {
    const existing = await this.requireOwnProduct(id)
    const patch = parseProductPatch(body)
    const next = applyProductPatch(existing, patch)
    assertProductNutrition(next)
    const filled = await this.autofill.fillProduct(next)
    const saved = await this.store.update(existing.id, {
      ...patch,
      nutritionBasis: filled.nutritionBasis ?? undefined,
      nutritionBasisGrams: filled.nutritionBasisGrams,
      nutritionSource: filled.nutritionSource,
      kcal: filled.kcal,
      protein: filled.protein,
      fat: filled.fat,
      carbs: filled.carbs,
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
