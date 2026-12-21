import { Inject, Injectable } from '@nestjs/common'
import { badRequest, notFound } from '../common/api-error'
import { FAMILY_MEMBERS_STORE, type FamilyMembersStore } from '../family/family-members-store'
import { toFamilyMember } from '../family/family-member'
import { isMealSlot, type MealPlanEntry } from '../meal-plan/meal-plan'
import { MEAL_PLAN_STORE, type MealPlanStore } from '../meal-plan/meal-plan-store'
import { isSlotPast } from '../meal-plan/slot-deadline'
import type { Product } from '../products/product'
import { PRODUCTS_STORE, type ProductsStore } from '../products/products-store'
import type { Recipe } from '../recipes/recipe'
import { RECIPES_STORE, type RecipesStore } from '../recipes/recipes-store'
import { aggregatedItemId, sourceKeyFromAggregatedId } from '../recipes/recipe-amount'
import type { ShoppingList, ShoppingListItem, ShoppingListPeriod } from './shopping-list'
import {
  aggregateShoppingRows,
  groupEntriesBySlot,
  shoppingRowsForSlot,
  type ScaledPlanIngredientRow,
} from './shopping-scale'
import { SHOPPING_LIST_STORE, type ShoppingListStore } from './shopping-list-store'
import {
  isEntryInShoppingPeriod,
  parseCheckDraft,
  parseItemId,
  parseShoppingPeriodQuery,
} from './shopping-list-validation'

@Injectable()
export class ShoppingListService {
  constructor(
    @Inject(SHOPPING_LIST_STORE) private readonly store: ShoppingListStore,
    @Inject(MEAL_PLAN_STORE) private readonly mealPlan: MealPlanStore,
    @Inject(RECIPES_STORE) private readonly recipes: RecipesStore,
    @Inject(PRODUCTS_STORE) private readonly products: ProductsStore,
    @Inject(FAMILY_MEMBERS_STORE) private readonly family: FamilyMembersStore,
  ) {}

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
    const items: ShoppingListItem[] = aggregateShoppingRows(ingredients).map((row) => ({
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
    const aggregated = aggregateShoppingRows(ingredients).find((row) => row.sourceKey === sourceKey)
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

  private async openPlanIngredients(
    period: ShoppingListPeriod,
  ): Promise<ScaledPlanIngredientRow[]> {
    const entries = (await this.mealPlan.listByRange(period.from, period.to)).filter((entry) => {
      if (!isMealSlot(entry.slot)) return false
      return (
        isEntryInShoppingPeriod(entry.date, entry.slot, period) &&
        !isSlotPast(entry.date, entry.slot)
      )
    })
    const [recipes, products, familyRecords] = await Promise.all([
      this.loadRecipes(entries),
      this.loadProducts(entries),
      this.family.list(),
    ])
    const family = familyRecords.map((record) => toFamilyMember(record, new Date()))
    return groupEntriesBySlot(entries).flatMap((group) =>
      shoppingRowsForSlot(group.entries, recipes, products, family),
    )
  }

  private async loadRecipes(entries: readonly MealPlanEntry[]): Promise<Map<string, Recipe>> {
    const ids = [
      ...new Set(
        entries.filter((entry) => entry.kind === 'recipe').map((entry) => entry.recipe.id),
      ),
    ]
    const recipes = new Map<string, Recipe>()
    for (const id of ids) {
      const recipe = await this.recipes.findById(id)
      if (recipe) recipes.set(id, recipe)
    }
    return recipes
  }

  private async loadProducts(entries: readonly MealPlanEntry[]): Promise<Map<string, Product>> {
    const ids = [
      ...new Set(
        entries.filter((entry) => entry.kind === 'product').map((entry) => entry.product.id),
      ),
    ]
    const products = new Map<string, Product>()
    for (const id of ids) {
      const product = await this.products.findById(id)
      if (product) products.set(id, product)
    }
    return products
  }
}
