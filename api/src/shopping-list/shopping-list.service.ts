import { Inject, Injectable } from '@nestjs/common'
import { badRequest, notFound } from '../common/api-error'
import {
  aggregateIngredients,
  aggregatedItemId,
  sourceKeyFromAggregatedId,
} from '../recipes/recipe-amount'
import type { ShoppingList, ShoppingListItem } from './shopping-list'
import { SHOPPING_LIST_STORE, type ShoppingListStore } from './shopping-list-store'
import { parseCheckDraft, parseItemId, parseRangeQuery } from './shopping-list-validation'

@Injectable()
export class ShoppingListService {
  constructor(@Inject(SHOPPING_LIST_STORE) private readonly store: ShoppingListStore) {}

  async getList(raw: { from?: string; to?: string }): Promise<ShoppingList> {
    const { from, to } = parseRangeQuery(raw)
    const [ingredients, overlays] = await Promise.all([
      this.store.listPlanIngredients(from, to),
      this.store.listOverlays(from, to),
    ])

    const overlayByKey = new Map(overlays.map((overlay) => [overlay.sourceKey, overlay]))
    const items: ShoppingListItem[] = aggregateIngredients(ingredients).map((row) => ({
      id: aggregatedItemId(row.sourceKey),
      kind: 'aggregated',
      name: row.name,
      amount: row.amount,
      checked: overlayByKey.get(row.sourceKey)?.checked ?? false,
    }))

    return { from, to, items }
  }

  async patchItem(
    rawId: string,
    body: unknown,
    range: { from?: string; to?: string },
  ): Promise<ShoppingListItem> {
    const id = parseItemId(rawId)
    const draft = parseCheckDraft(body)
    const sourceKey = sourceKeyFromAggregatedId(id)
    if (sourceKey === null) {
      throw badRequest('Нельзя изменить позицию вне списка из плана')
    }

    const { from, to } = parseRangeQuery(range)
    const ingredients = await this.store.listPlanIngredients(from, to)
    const aggregated = aggregateIngredients(ingredients).find((row) => row.sourceKey === sourceKey)
    if (!aggregated) {
      throw notFound('Позиция списка не найдена')
    }

    const overlay = await this.store.upsertOverlay(from, to, sourceKey, draft.checked)
    return {
      id,
      kind: 'aggregated',
      name: aggregated.name,
      amount: aggregated.amount,
      checked: overlay.checked,
    }
  }
}
