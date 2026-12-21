import { Inject, Injectable } from '@nestjs/common'
import { badRequest, notFound } from '../common/api-error'
import { isMealSlot } from '../meal-plan/meal-plan'
import { isSlotPast } from '../meal-plan/slot-deadline'
import {
  aggregateIngredients,
  aggregatedItemId,
  sourceKeyFromAggregatedId,
} from '../recipes/recipe-amount'
import type { ShoppingList, ShoppingListItem, ShoppingListPeriod } from './shopping-list'
import { SHOPPING_LIST_STORE, type ShoppingListStore } from './shopping-list-store'
import { parseCheckDraft, parseItemId, parseShoppingPeriodQuery } from './shopping-list-validation'

@Injectable()
export class ShoppingListService {
  constructor(@Inject(SHOPPING_LIST_STORE) private readonly store: ShoppingListStore) {}

  async getList(raw: {
    from?: string
    to?: string
    fromSlot?: string
    toSlot?: string
  }): Promise<ShoppingList> {
    const period = parseShoppingPeriodQuery(raw)
    const [ingredients, overlays] = await Promise.all([
      this.openPlanIngredients(period),
      this.store.listOverlays(period),
    ])

    const overlayByKey = new Map(overlays.map((overlay) => [overlay.sourceKey, overlay]))
    const items: ShoppingListItem[] = aggregateIngredients(ingredients).map((row) => ({
      id: aggregatedItemId(row.sourceKey),
      kind: 'aggregated',
      name: row.name,
      amount: row.amount,
      category: row.category,
      checked: overlayByKey.get(row.sourceKey)?.checked ?? false,
    }))

    return {
      from: period.from,
      to: period.to,
      fromSlot: period.fromSlot,
      toSlot: period.toSlot,
      items,
    }
  }

  async patchItem(
    rawId: string,
    body: unknown,
    range: { from?: string; to?: string; fromSlot?: string; toSlot?: string },
  ): Promise<ShoppingListItem> {
    const id = parseItemId(rawId)
    const draft = parseCheckDraft(body)
    const sourceKey = sourceKeyFromAggregatedId(id)
    if (sourceKey === null) {
      throw badRequest('Нельзя изменить позицию вне списка из плана')
    }

    const period = parseShoppingPeriodQuery(range)
    const ingredients = await this.openPlanIngredients(period)
    const aggregated = aggregateIngredients(ingredients).find((row) => row.sourceKey === sourceKey)
    if (!aggregated) {
      throw notFound('Позиция списка не найдена')
    }

    const overlay = await this.store.upsertOverlay(period, sourceKey, draft.checked)
    return {
      id,
      kind: 'aggregated',
      name: aggregated.name,
      amount: aggregated.amount,
      category: aggregated.category,
      checked: overlay.checked,
    }
  }

  private async openPlanIngredients(period: ShoppingListPeriod) {
    const ingredients = await this.store.listPlanIngredients(period)
    return ingredients.filter((row) => isMealSlot(row.slot) && !isSlotPast(row.date, row.slot))
  }
}
