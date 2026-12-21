import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { Product } from '../products/product'
import type { ProductListPage, ProductListQuery, ProductsStore } from '../products/products-store'
import { normalizeIngredientName } from '../recipes/recipe-amount'
import { AmountGramsSuggestService } from './amount-grams-suggest'
import type { AmountGramsAiService } from './amount-grams-ai'
import { parseAmountGramsAiResponse } from './amount-grams-ai'

const apple: Product = {
  id: 'p1',
  name: 'Яблоко',
  brand: null,
  owner: 'user',
  defaultUnit: 'шт',
  typicalPieceGrams: 50,
  kcal: null,
  protein: null,
  fat: null,
  carbs: null,
  nutritionBasis: 'per100g',
  nutritionBasisGrams: null,
  nutritionSource: null,
}

class MemoryProductsStore implements ProductsStore {
  constructor(private readonly items: Product[]) {}

  async list(query: ProductListQuery): Promise<ProductListPage> {
    const q = query.q.trim().toLocaleLowerCase('ru-RU')
    const items =
      q === ''
        ? this.items
        : this.items.filter((product) => product.name.toLocaleLowerCase('ru-RU').includes(q))
    return { items, total: items.length, page: 1, pageSize: items.length }
  }

  async findById(): Promise<Product | undefined> {
    return undefined
  }

  async findTypicalPieceGramsByName(name: string): Promise<number | null> {
    const normalized = normalizeIngredientName(name)
    const match = this.items.find(
      (product) =>
        normalizeIngredientName(product.name) === normalized && product.typicalPieceGrams !== null,
    )
    return match?.typicalPieceGrams ?? null
  }

  async insert(product: Product): Promise<Product> {
    return product
  }

  async update(): Promise<Product | undefined> {
    return undefined
  }

  async remove(): Promise<boolean> {
    return false
  }
}

function serviceWith(
  products: Product[],
  estimate: AmountGramsAiService['estimateGrams'],
): AmountGramsSuggestService {
  return new AmountGramsSuggestService(new MemoryProductsStore(products), {
    estimateGrams: estimate,
  } as AmountGramsAiService)
}

describe('AmountGramsSuggestService', () => {
  it('returns parser grams without calling AI', async () => {
    const service = serviceWith([], async () => {
      throw new Error('AI should not run on parser hit')
    })
    assert.deepEqual(await service.suggest({ name: 'Мука', amount: '200 г' }), {
      amountGrams: 200,
      source: 'parser',
    })
    assert.deepEqual(await service.suggest({ name: 'Мука', amount: '2 кг' }), {
      amountGrams: 2000,
      source: 'parser',
    })
  })

  it('uses product typical piece grams for шт', async () => {
    const service = serviceWith([apple], async () => {
      throw new Error('AI should not run on product hit')
    })
    assert.deepEqual(await service.suggest({ name: 'яблоко', amount: '2 шт' }), {
      amountGrams: 100,
      source: 'product',
    })
  })

  it('falls back to AI when pieces have no typical weight', async () => {
    const service = serviceWith([], async () => 180)
    assert.deepEqual(await service.suggest({ name: 'Яблоко', amount: '2 шт' }), {
      amountGrams: 180,
      source: 'ai',
    })
  })

  it('returns null when AI fails', async () => {
    const service = serviceWith([], async () => null)
    assert.deepEqual(await service.suggest({ name: 'Яблоко', amount: '2 шт' }), {
      amountGrams: null,
      source: null,
    })
  })

  it('ignores a manual amountGrams field in the suggest body', async () => {
    const service = serviceWith([], async () => {
      throw new Error('AI should not run on parser hit')
    })
    assert.deepEqual(await service.suggest({ name: 'Мука', amount: '200 г', amountGrams: 999 }), {
      amountGrams: 200,
      source: 'parser',
    })
  })
})

describe('parseAmountGramsAiResponse', () => {
  it('reads a positive amount and rejects broken payloads', () => {
    assert.equal(parseAmountGramsAiResponse('{"amountGrams":180}'), 180)
    assert.equal(parseAmountGramsAiResponse('not json'), null)
    assert.equal(parseAmountGramsAiResponse('{"amountGrams":0}'), null)
  })
})
