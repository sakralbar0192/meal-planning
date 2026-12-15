import { normalizeIngredientName } from './recipe-amount'
import type { Ingredient } from './recipe'

export type IngredientDraftInput = {
  id: string
  name: string
  amount: string
}

export type IngredientPartitionSlot =
  | { kind: 'kept'; ingredient: Ingredient }
  | { kind: 'enrich'; draft: IngredientDraftInput }

export function partitionIngredientsForEnrichment(
  existing: readonly Ingredient[],
  draft: readonly IngredientDraftInput[],
): IngredientPartitionSlot[] {
  const byId = new Map(existing.map((ingredient) => [ingredient.id, ingredient]))
  return draft.map((item) => {
    const previous = byId.get(item.id)
    if (
      previous &&
      normalizeIngredientName(previous.name) === normalizeIngredientName(item.name)
    ) {
      return {
        kind: 'kept' as const,
        ingredient: {
          ...previous,
          amount: item.amount,
        },
      }
    }
    return {
      kind: 'enrich' as const,
      draft: {
        id: item.id,
        name: item.name,
        amount: item.amount,
      },
    }
  })
}
