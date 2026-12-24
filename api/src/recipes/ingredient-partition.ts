import { normalizeIngredientName } from './recipe-amount'
import { normalizeIngredient, type Ingredient } from './recipe'
import type { NutritionSource } from '../nutrition/nutrition'

export type IngredientDraftInput = {
  id: string
  name: string
  amount: string
  category?: string
  kcal?: number | null
  protein?: number | null
  fat?: number | null
  carbs?: number | null
  nutritionSource?: NutritionSource | null
  amountGrams?: number | null
}

export type IngredientPartitionSlot =
  { kind: 'kept'; ingredient: Ingredient } | { kind: 'enrich'; draft: IngredientDraftInput }

export function partitionIngredientsForEnrichment(
  existing: readonly Ingredient[],
  draft: readonly IngredientDraftInput[],
): IngredientPartitionSlot[] {
  const byId = new Map(existing.map((ingredient) => [ingredient.id, ingredient]))
  return draft.map((item) => {
    const previous = byId.get(item.id)
    if (previous && normalizeIngredientName(previous.name) === normalizeIngredientName(item.name)) {
      return {
        kind: 'kept' as const,
        ingredient: mergeKeptIngredient(previous, item),
      }
    }
    return {
      kind: 'enrich' as const,
      draft: item,
    }
  })
}

function mergeKeptIngredient(previous: Ingredient, draft: IngredientDraftInput): Ingredient {
  const macrosProvided =
    draft.kcal !== undefined ||
    draft.protein !== undefined ||
    draft.fat !== undefined ||
    draft.carbs !== undefined

  return normalizeIngredient({
    ...previous,
    amount: draft.amount,
    kcal: macrosProvided ? (draft.kcal ?? null) : previous.kcal,
    protein: macrosProvided ? (draft.protein ?? null) : previous.protein,
    fat: macrosProvided ? (draft.fat ?? null) : previous.fat,
    carbs: macrosProvided ? (draft.carbs ?? null) : previous.carbs,
    nutritionSource: macrosProvided ? draft.nutritionSource : previous.nutritionSource,
    amountGrams: draft.amountGrams !== undefined ? draft.amountGrams : previous.amountGrams,
  })
}
