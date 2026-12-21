import { Injectable, Logger } from '@nestjs/common'
import { chatCompletion, readGigaChatConfig } from '../ingredient-ai/gigachat-client'
import type { NutritionMacros } from './nutrition'

const SYSTEM_PROMPT = `Оцени КБЖУ продукта на 100 г.
Верни ТОЛЬКО JSON без markdown:
{"kcal": number, "protein": number, "fat": number, "carbs": number}
Числа неотрицательные. Если не уверен — всё равно дай приблизительную оценку.`

export type NutritionAiEstimator = {
  estimatePer100g(name: string): Promise<NutritionMacros | null>
}

@Injectable()
export class NutritionAiService implements NutritionAiEstimator {
  private readonly logger = new Logger(NutritionAiService.name)

  async estimatePer100g(name: string): Promise<NutritionMacros | null> {
    const config = readGigaChatConfig()
    if (!config) return null
    try {
      const raw = await chatCompletion(config, [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: name },
      ])
      return parseNutritionAiResponse(raw)
    } catch (error) {
      this.logger.warn(
        `Nutrition AI failed for "${name}": ${error instanceof Error ? error.message : error}`,
      )
      return null
    }
  }
}

export function parseNutritionAiResponse(raw: string): NutritionMacros | null {
  const match = raw.match(/\{[\s\S]*\}/)
  if (!match) return null
  try {
    const parsed = JSON.parse(match[0]) as Record<string, unknown>
    const macros = {
      kcal: asNonNegative(parsed.kcal),
      protein: asNonNegative(parsed.protein),
      fat: asNonNegative(parsed.fat),
      carbs: asNonNegative(parsed.carbs),
    }
    if (
      macros.kcal === null ||
      macros.protein === null ||
      macros.fat === null ||
      macros.carbs === null
    ) {
      return null
    }
    return macros
  } catch {
    return null
  }
}

function asNonNegative(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null
  return value
}
