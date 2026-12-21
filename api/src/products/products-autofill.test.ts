import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { NutritionAutofillService } from '../nutrition/nutrition-autofill'
import type { NutritionAiService } from '../nutrition/nutrition-ai'
import { copyProduct, type Product, type ProductPatch } from './product'
import type { ProductListPage, ProductListQuery, ProductsStore } from './products-store'
import { ProductsService } from './products.service'

class MemoryProductsStore implements ProductsStore {
  private readonly products = new Map<string, Product>()

  async list(_query: ProductListQuery): Promise<ProductListPage> {
    const items = [...this.products.values()]
    return { items, total: items.length, page: 1, pageSize: items.length }
  }

  async findById(id: string): Promise<Product | undefined> {
    const product = this.products.get(id)
    return product ? copyProduct(product) : undefined
  }

  async findTypicalPieceGramsByName(): Promise<number | null> {
    return null
  }

  async insert(product: Product): Promise<Product> {
    this.products.set(product.id, copyProduct(product))
    return copyProduct(product)
  }

  async update(id: string, patch: ProductPatch): Promise<Product | undefined> {
    const existing = this.products.get(id)
    if (!existing) return undefined
    const next = { ...existing, ...patch }
    this.products.set(id, next)
    return copyProduct(next)
  }

  async remove(id: string): Promise<boolean> {
    return this.products.delete(id)
  }
}

function serviceWithAi(estimate: NutritionAiService['estimatePer100g']): ProductsService {
  const autofill = new NutritionAutofillService({
    estimatePer100g: estimate,
  } as NutritionAiService)
  return new ProductsService(new MemoryProductsStore(), autofill)
}

describe('ProductsService nutrition autofill', () => {
  it('fills empty product macros from the reference catalog', async () => {
    const service = serviceWithAi(async () => {
      throw new Error('AI should not run on reference hit')
    })
    const created = await service.create({
      name: 'Помидоры',
      defaultUnit: 'г',
    })
    assert.equal(created.nutritionSource, 'reference_ru')
    assert.equal(created.kcal, 18)
    assert.equal(created.nutritionBasis, 'per100g')
  })

  it('keeps manual macros on create and on a brand-only patch', async () => {
    const service = serviceWithAi(async () => ({
      kcal: 1,
      protein: 1,
      fat: 1,
      carbs: 1,
    }))
    const created = await service.create({
      name: 'Помидоры',
      defaultUnit: 'г',
      kcal: 30,
      protein: 1,
      fat: 0.2,
      carbs: 4,
    })
    assert.equal(created.nutritionSource, 'manual')
    assert.equal(created.kcal, 30)

    const patched = await service.update(created.id, { brand: 'Ферма' })
    assert.equal(patched.nutritionSource, 'manual')
    assert.equal(patched.kcal, 30)
    assert.equal(patched.brand, 'Ферма')
  })

  it('keeps a later manual patch after reference autofill', async () => {
    const service = serviceWithAi(async () => null)
    const created = await service.create({
      name: 'Помидоры',
      defaultUnit: 'г',
    })
    assert.equal(created.nutritionSource, 'reference_ru')

    const patched = await service.update(created.id, {
      kcal: 22,
      protein: 1.1,
      fat: 0.3,
      carbs: 4.2,
    })
    assert.equal(patched.nutritionSource, 'manual')
    assert.equal(patched.kcal, 22)

    const renamed = await service.update(created.id, { name: 'Томаты' })
    assert.equal(renamed.nutritionSource, 'manual')
    assert.equal(renamed.kcal, 22)
  })

  it('falls back to AI and leaves fields empty when AI fails', async () => {
    const withAi = serviceWithAi(async () => ({
      kcal: 40,
      protein: 2,
      fat: 1,
      carbs: 7,
    }))
    const filled = await withAi.create({ name: 'Хлеб домашний', defaultUnit: 'шт' })
    assert.equal(filled.nutritionSource, 'ai')
    assert.equal(filled.kcal, 40)

    const withoutAi = serviceWithAi(async () => null)
    const empty = await withoutAi.create({ name: 'Хлеб домашний', defaultUnit: 'шт' })
    assert.equal(empty.nutritionSource, null)
    assert.equal(empty.kcal, null)
  })
})
