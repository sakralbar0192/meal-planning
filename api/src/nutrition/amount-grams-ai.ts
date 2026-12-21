import { Injectable, Logger } from '@nestjs/common'
import { chatCompletion, readGigaChatConfig } from '../ingredient-ai/gigachat-client'

const SYSTEM_PROMPT = `Оцени каноническую массу в граммах для количества продукта.
Верни ТОЛЬКО JSON без markdown:
{"amountGrams": number}
Число строго больше нуля. Если не уверен — всё равно дай приблизительную оценку.`

export type AmountGramsEstimator = {
  estimateGrams(name: string, amount: string): Promise<number | null>
}

@Injectable()
export class AmountGramsAiService implements AmountGramsEstimator {
  private readonly logger = new Logger(AmountGramsAiService.name)

  async estimateGrams(name: string, amount: string): Promise<number | null> {
    const config = readGigaChatConfig()
    if (!config) return null
    try {
      const raw = await chatCompletion(config, [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: `${name}: ${amount}` },
      ])
      return parseAmountGramsAiResponse(raw)
    } catch (error) {
      this.logger.warn(
        `Amount grams AI failed for "${name}" / "${amount}": ${
          error instanceof Error ? error.message : error
        }`,
      )
      return null
    }
  }
}

export function parseAmountGramsAiResponse(raw: string): number | null {
  const match = raw.match(/\{[\s\S]*\}/)
  if (!match) return null
  try {
    const parsed = JSON.parse(match[0]) as Record<string, unknown>
    const value = parsed.amountGrams
    if (typeof value !== 'number' || !Number.isFinite(value) || !(value > 0)) return null
    return value
  } catch {
    return null
  }
}
