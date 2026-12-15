import { Injectable, Logger } from '@nestjs/common'
import { normalizeIngredientName } from '../recipes/recipe-amount'
import {
  DEFAULT_INGREDIENT_CATEGORY,
  INGREDIENT_CATEGORIES,
  normalizeIngredientCategory,
  type IngredientCategory,
} from './ingredient-categories'
import { chatCompletion, readGigaChatConfig } from './gigachat-client'

export const PROMPT_NAMES_PER_CATEGORY = 80

export type EnrichmentAction = 'reuse' | 'create' | 'fallback'

export type IngredientEnrichmentDecision = {
  inputName: string
  category: IngredientCategory
  action: EnrichmentAction
  outputName: string
  notes: string
}

export type IngredientAiRunStatus = 'ok' | 'fallback' | 'error'

export type IngredientAiRunRecord = {
  id: string
  recipeId: string
  model: string
  status: IngredientAiRunStatus
  summary: string
  decisions: IngredientEnrichmentDecision[]
  requestExcerpt: string | null
  responseExcerpt: string | null
}

export type EnrichmentIngredientInput = {
  id: string
  name: string
  amount: string
}

export type EnrichedIngredient = EnrichmentIngredientInput & {
  category: IngredientCategory
  nameOriginal: string
  aiRunId: string
}

export type EnrichIngredientsResult = {
  ingredients: EnrichedIngredient[]
  run: IngredientAiRunRecord
}

const SYSTEM_PROMPT = `Ты помощник семейного списка покупок.
Для каждого ингредиента выбери категорию СТРОГО из списка и реши, совпадает ли название с уже существующим в этой категории.
Правила:
- категория только из переданного каталога;
- зелень и травы (укроп, базилик, петрушка и т.п.) относи к «Овощи»;
- если новое имя — синоним существующего (Томат/Помидор), action=reuse и name=точное существующее имя;
- иначе action=create и name=аккуратное каноническое написание на русском с заглавной буквы;
- не выдумывай имена вне входных данных и списка существующих;
- верни ТОЛЬКО JSON-массив объектов без markdown:
[{"index":0,"category":"Овощи","action":"reuse"|"create","name":"..."}]
Индексы соответствуют порядку входных ингредиентов.`

@Injectable()
export class IngredientEnrichmentService {
  private readonly logger = new Logger(IngredientEnrichmentService.name)

  async enrichIngredients(
    recipeId: string,
    drafts: readonly EnrichmentIngredientInput[],
    existingNamesByCategory: ReadonlyMap<string, readonly string[]>,
  ): Promise<EnrichIngredientsResult> {
    const runId = crypto.randomUUID()
    const config = readGigaChatConfig()
    const model = config?.model ?? 'none'

    if (!config || drafts.length === 0) {
      return this.fallbackResult(
        runId,
        recipeId,
        model,
        drafts,
        config ? 'Нет ингредиентов для enrichment' : 'GIGACHAT_CREDENTIALS не задан',
        'fallback',
      )
    }

    const userPayload = {
      categories: INGREDIENT_CATEGORIES,
      existingNamesByCategory: Object.fromEntries(
        INGREDIENT_CATEGORIES.map((category) => [
          category,
          capNamesForPrompt(existingNamesByCategory.get(category) ?? []),
        ]),
      ),
      ingredients: drafts.map((draft, index) => ({
        index,
        name: draft.name.trim().replace(/\s+/g, ' '),
      })),
    }
    const requestExcerpt = JSON.stringify(userPayload).slice(0, 4000)

    try {
      const responseText = await chatCompletion(config, [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: JSON.stringify(userPayload) },
      ])
      const parsed = parseModelDecisions(responseText, drafts.length)
      if (parsed === null) {
        return this.fallbackResult(
          runId,
          recipeId,
          model,
          drafts,
          'Не удалось разобрать JSON ответа GigaChat',
          'error',
          requestExcerpt,
          responseText.slice(0, 4000),
        )
      }

      const decisions: IngredientEnrichmentDecision[] = drafts.map((draft, index) => {
        const inputName = draft.name.trim().replace(/\s+/g, ' ')
        const row = parsed[index]
        if (!row) {
          return {
            inputName,
            category: DEFAULT_INGREDIENT_CATEGORY,
            action: 'fallback',
            outputName: inputName,
            notes: 'Нет решения модели для индекса',
          }
        }
        const category = normalizeIngredientCategory(row.category)
        const existing = existingNamesByCategory.get(category) ?? []
        if (row.action === 'reuse') {
          const reused =
            findExistingName(existing, row.name) ?? findExistingName(existing, inputName)
          if (reused) {
            return {
              inputName,
              category,
              action: 'reuse',
              outputName: reused,
              notes: reused === inputName ? 'Совпало с существующим' : `Синоним → ${reused}`,
            }
          }
          return {
            inputName,
            category,
            action: 'create',
            outputName: canonicalizeName(inputName),
            notes: 'reuse указан, но имя не найдено в категории — create',
          }
        }
        return {
          inputName,
          category,
          action: 'create',
          outputName: resolveCreateOutputName(inputName, row.name),
          notes: 'Новое имя',
        }
      })

      const run = buildRunRecord({
        id: runId,
        recipeId,
        model,
        status: 'ok',
        decisions,
        requestExcerpt,
        responseExcerpt: responseText.slice(0, 4000),
        summaryPrefix: 'GigaChat enrichment ok',
      })
      this.logRun(run)
      return {
        ingredients: drafts.map((draft, index) => ({
          ...draft,
          name: decisions[index]!.outputName,
          category: decisions[index]!.category,
          nameOriginal: decisions[index]!.inputName,
          aiRunId: runId,
        })),
        run,
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      return this.fallbackResult(
        runId,
        recipeId,
        model,
        drafts,
        `Ошибка GigaChat: ${message}`,
        'error',
        requestExcerpt,
        null,
      )
    }
  }

  private fallbackResult(
    runId: string,
    recipeId: string,
    model: string,
    drafts: readonly EnrichmentIngredientInput[],
    reason: string,
    status: IngredientAiRunStatus,
    requestExcerpt: string | null = null,
    responseExcerpt: string | null = null,
  ): EnrichIngredientsResult {
    const decisions: IngredientEnrichmentDecision[] = drafts.map((draft) => {
      const inputName = draft.name.trim().replace(/\s+/g, ' ')
      return {
        inputName,
        category: DEFAULT_INGREDIENT_CATEGORY,
        action: 'fallback',
        outputName: inputName,
        notes: reason,
      }
    })
    const run = buildRunRecord({
      id: runId,
      recipeId,
      model,
      status,
      decisions,
      requestExcerpt,
      responseExcerpt,
      summaryPrefix: `GigaChat enrichment ${status}`,
    })
    this.logRun(run)
    return {
      ingredients: drafts.map((draft, index) => ({
        ...draft,
        name: decisions[index]!.outputName,
        category: decisions[index]!.category,
        nameOriginal: decisions[index]!.inputName,
        aiRunId: runId,
      })),
      run,
    }
  }

  private logRun(run: IngredientAiRunRecord): void {
    const reuse = run.decisions.filter((d) => d.action === 'reuse').length
    const create = run.decisions.filter((d) => d.action === 'create').length
    const fallback = run.decisions.filter((d) => d.action === 'fallback').length
    this.logger.log(
      JSON.stringify({
        ai_run_id: run.id,
        recipe_id: run.recipeId,
        model: run.model,
        status: run.status,
        summary: run.summary,
        reuse,
        create,
        fallback,
        decisions: run.decisions,
      }),
    )
  }
}

function buildRunRecord(input: {
  id: string
  recipeId: string
  model: string
  status: IngredientAiRunStatus
  decisions: IngredientEnrichmentDecision[]
  requestExcerpt: string | null
  responseExcerpt: string | null
  summaryPrefix: string
}): IngredientAiRunRecord {
  const reuse = input.decisions.filter((d) => d.action === 'reuse').length
  const create = input.decisions.filter((d) => d.action === 'create').length
  const fallback = input.decisions.filter((d) => d.action === 'fallback').length
  return {
    id: input.id,
    recipeId: input.recipeId,
    model: input.model,
    status: input.status,
    summary: `${input.summaryPrefix}: ${input.decisions.length} ингредиентов (reuse=${reuse}, create=${create}, fallback=${fallback})`,
    decisions: input.decisions,
    requestExcerpt: input.requestExcerpt,
    responseExcerpt: input.responseExcerpt,
  }
}

export function resolveCreateOutputName(inputName: string, modelName: string): string {
  if (normalizeIngredientName(modelName) === normalizeIngredientName(inputName)) {
    return canonicalizeName(modelName || inputName)
  }
  return canonicalizeName(inputName)
}

export function capNamesForPrompt(
  names: readonly string[],
  limit: number = PROMPT_NAMES_PER_CATEGORY,
): string[] {
  return names.slice(0, limit)
}

export function parseModelDecisions(
  text: string,
  expectedLength: number,
): Array<{ category: string; action: string; name: string }> | null {
  const raw = extractJsonArray(text)
  if (raw === null) return null
  const byIndex = new Map<number, { category: string; action: string; name: string }>()
  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const record = item as Record<string, unknown>
    const index = typeof record.index === 'number' ? record.index : Number(record.index)
    if (!Number.isInteger(index) || index < 0 || index >= expectedLength) continue
    const category = typeof record.category === 'string' ? record.category : ''
    const action = typeof record.action === 'string' ? record.action : 'create'
    const name = typeof record.name === 'string' ? record.name : ''
    byIndex.set(index, { category, action, name })
  }
  if (byIndex.size === 0) return null
  return Array.from({ length: expectedLength }, (_, index) => byIndex.get(index)).map(
    (row) => row ?? { category: DEFAULT_INGREDIENT_CATEGORY, action: 'create', name: '' },
  )
}

function extractJsonArray(text: string): unknown[] | null {
  const trimmed = text.trim()
  if (trimmed === '') return null
  try {
    const data = JSON.parse(trimmed) as unknown
    return Array.isArray(data) ? data : null
  } catch {
    const match = trimmed.match(/\[[\s\S]*\]/)
    if (!match) return null
    try {
      const data = JSON.parse(match[0]) as unknown
      return Array.isArray(data) ? data : null
    } catch {
      return null
    }
  }
}

function findExistingName(existing: readonly string[], candidate: string): string | undefined {
  const normalized = candidate.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru-RU')
  return existing.find(
    (name) => name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru-RU') === normalized,
  )
}

function canonicalizeName(name: string): string {
  const trimmed = name.trim().replace(/\s+/g, ' ')
  if (trimmed === '') return trimmed
  return trimmed.charAt(0).toLocaleUpperCase('ru-RU') + trimmed.slice(1)
}
