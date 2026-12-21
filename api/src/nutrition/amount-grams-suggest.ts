import { Inject, Injectable } from '@nestjs/common'
import { badRequest } from '../common/api-error'
import { PRODUCTS_STORE, type ProductsStore } from '../products/products-store'
import { AmountGramsAiService } from './amount-grams-ai'
import { gramsFromPieceCount, parseAmountToGrams, parsePieceCount } from './amount-grams'

export type AmountGramsSuggestSource = 'parser' | 'product' | 'ai' | null

export type AmountGramsSuggestResult = {
  amountGrams: number | null
  source: AmountGramsSuggestSource
}

@Injectable()
export class AmountGramsSuggestService {
  constructor(
    @Inject(PRODUCTS_STORE) private readonly products: ProductsStore,
    @Inject(AmountGramsAiService) private readonly ai: AmountGramsAiService,
  ) {}

  async suggest(body: unknown): Promise<AmountGramsSuggestResult> {
    const input = parseSuggestBody(body)
    const parsedGrams = parseAmountToGrams(input.amount)
    if (parsedGrams !== null) {
      return { amountGrams: parsedGrams, source: 'parser' }
    }

    const pieceCount = parsePieceCount(input.amount)
    if (pieceCount !== null) {
      const typicalPieceGrams = await this.products.findTypicalPieceGramsByName(input.name)
      const grams =
        typicalPieceGrams === null ? null : gramsFromPieceCount(pieceCount, typicalPieceGrams)
      if (grams !== null) {
        return { amountGrams: grams, source: 'product' }
      }
    }

    const estimated = await this.ai.estimateGrams(input.name, input.amount)
    if (estimated !== null) {
      return { amountGrams: estimated, source: 'ai' }
    }
    return { amountGrams: null, source: null }
  }
}

function parseSuggestBody(body: unknown): { name: string; amount: string } {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw badRequest('Тело запроса должно быть объектом')
  }
  const record = body as Record<string, unknown>
  return {
    name: requireText(record.name, 'Введите ингредиент'),
    amount: requireText(record.amount, 'Укажите количество'),
  }
}

function requireText(value: unknown, emptyMessage: string): string {
  if (typeof value !== 'string') {
    throw badRequest(emptyMessage)
  }
  const trimmed = value.trim()
  if (trimmed === '') {
    throw badRequest(emptyMessage)
  }
  return trimmed
}
