import { DEFAULT_INGREDIENT_CATEGORY } from '../ingredient-ai/ingredient-categories'
import type { FamilyMember } from '../family/family-member'
import {
  isMainEntry,
  type MealPlanEntry,
  type MealPlanProductEntry,
  type MealSlot,
  type ProductUnit,
} from '../meal-plan/meal-plan'
import { calcRecipeNutrition } from '../nutrition/nutrition-calc'
import { calcSlotShares, type SlotShareMain } from '../nutrition/slot-share-calc'
import { productQuantityKcal } from '../products/product-kcal'
import type { Product } from '../products/product'
import {
  aggregateIngredients,
  aggregationSourceKey,
  formatQuantityAmount,
  parseAmount,
  type AggregatedIngredient,
} from '../recipes/recipe-amount'
import type { Recipe } from '../recipes/recipe'
import type { PlanIngredientRow } from './shopping-list-store'

const CEIL_UNITS = new Set(['шт', 'г', 'мл'])

export type ScaledPlanIngredientRow = PlanIngredientRow & {
  scaled: boolean
}

export function ceilShoppingQuantity(value: number, unit: string): number {
  if (!CEIL_UNITS.has(unit)) return value
  const nearest = Math.round(value)
  if (Math.abs(value - nearest) < 1e-9) return nearest
  return Math.ceil(value)
}

export function scaleAmount(amount: string, factor: number): string {
  const parsed = parseAmount(amount)
  if (parsed.kind !== 'quantity') return amount.trim()
  return formatQuantityAmount(parsed.value * factor, parsed.unit)
}

export function ceilAmount(amount: string): string {
  const parsed = parseAmount(amount)
  if (parsed.kind !== 'quantity') return amount.trim()
  return formatQuantityAmount(ceilShoppingQuantity(parsed.value, parsed.unit), parsed.unit)
}

export function aggregateShoppingRows(
  rows: readonly ScaledPlanIngredientRow[],
): AggregatedIngredient[] {
  return aggregateIngredients(rows).map((item) => {
    const sources = rows.filter(
      (row) => aggregationSourceKey(row.name, row.amount) === item.sourceKey,
    )
    if (sources.length > 0 && sources.every((row) => row.scaled)) {
      return { ...item, amount: ceilAmount(item.amount) }
    }
    return item
  })
}

export function shoppingRowsForSlot(
  entries: readonly MealPlanEntry[],
  recipes: ReadonlyMap<string, Recipe>,
  products: ReadonlyMap<string, Product>,
  family: readonly FamilyMember[],
): ScaledPlanIngredientRow[] {
  const factors = slotScaleFactors(entries, recipes, products, family)
  const rows: ScaledPlanIngredientRow[] = []
  for (const entry of entries) {
    const factor = factors?.get(entry.id) ?? 1
    const scaled = factors !== null
    if (entry.kind === 'recipe') {
      const recipe = recipes.get(entry.recipe.id)
      if (!recipe) continue
      for (const ingredient of recipe.ingredients) {
        rows.push(
          row(
            entry,
            ingredient.name,
            finishAmount(ingredient.amount, factor, scaled),
            ingredient.category,
            scaled,
          ),
        )
      }
      continue
    }
    if (entry.kind !== 'product') continue
    const unit = entry.unit ?? entry.product.defaultUnit
    rows.push(
      row(
        entry,
        entry.product.name,
        finishAmount(`${entry.quantity} ${unit}`, factor, scaled),
        DEFAULT_INGREDIENT_CATEGORY,
        scaled,
      ),
    )
  }
  return rows
}

function slotScaleFactors(
  entries: readonly MealPlanEntry[],
  recipes: ReadonlyMap<string, Recipe>,
  products: ReadonlyMap<string, Product>,
  family: readonly FamilyMember[],
): Map<string, number> | null {
  const mains = entries.filter((entry) => isMainEntry(entry))
  if (mains.length === 0) return new Map(entries.map((entry) => [entry.id, 1]))

  const portionsOnly = mains.every((entry) => entry.servingMode === 'portions')
  if (portionsOnly) {
    const factors = new Map<string, number>()
    for (const entry of entries) {
      if (!isMainEntry(entry) || entry.servingMode !== 'portions') {
        factors.set(entry.id, 1)
        continue
      }
      const factor = mainFactor(entry, entry.portions, recipes)
      if (factor === null) return null
      factors.set(entry.id, factor)
    }
    return factors
  }

  const shareMains: SlotShareMain[] = []
  for (const main of mains) {
    const kcalPerPortion = mainPortionKcal(main, recipes, products)
    if (kcalPerPortion === null) return null
    if (main.servingMode === 'portions') {
      shareMains.push({
        id: main.id,
        kcalPerPortion,
        servingMode: 'portions',
        portions: main.portions,
      })
    } else {
      shareMains.push({
        id: main.id,
        kcalPerPortion,
        servingMode: 'eaters',
        eaterMemberIds: [...main.eaterMemberIds],
      })
    }
  }

  let sidesKcal = 0
  for (const entry of entries) {
    if (entry.role !== 'side') continue
    const kcal = sideKcal(entry, products)
    if (kcal === null) return null
    sidesKcal += kcal
  }

  const slot = entries[0]?.slot
  if (!slot) return null
  try {
    const shares = calcSlotShares({
      targets: family.map((member) => ({
        memberId: member.id,
        slotTargetKcal: member.slotTargets[slot],
      })),
      mains: shareMains,
      sidesKcal,
    })
    const factors = new Map<string, number>()
    for (const entry of entries) {
      if (!isMainEntry(entry)) {
        factors.set(entry.id, 1)
        continue
      }
      const portions = shares.mains.find((main) => main.id === entry.id)?.portionsToCook
      if (portions === undefined) return null
      const factor = mainFactor(entry, portions, recipes)
      if (factor === null) return null
      factors.set(entry.id, factor)
    }
    return factors
  } catch {
    return null
  }
}

function mainFactor(
  entry: MealPlanEntry,
  portionsToCook: number,
  recipes: ReadonlyMap<string, Recipe>,
): number | null {
  if (entry.kind === 'recipe') {
    const servings = recipes.get(entry.recipe.id)?.servings
    if (servings === undefined || !(servings > 0)) return null
    return portionsToCook / servings
  }
  return portionsToCook
}

function mainPortionKcal(
  entry: MealPlanEntry,
  recipes: ReadonlyMap<string, Recipe>,
  products: ReadonlyMap<string, Product>,
): number | null {
  if (entry.kind === 'recipe') return recipePortionKcal(recipes.get(entry.recipe.id))
  if (entry.kind !== 'product' || entry.role !== 'main') return null
  return productEntryKcal(entry, products)
}

function sideKcal(entry: MealPlanEntry, products: ReadonlyMap<string, Product>): number | null {
  if (entry.kind !== 'product') return null
  return productEntryKcal(entry, products)
}

function recipePortionKcal(recipe: Recipe | undefined): number | null {
  if (!recipe) return null
  const totals = calcRecipeNutrition(
    recipe.ingredients.map((ingredient) => ({
      amountGrams: ingredient.amountGrams ?? null,
      kcal: ingredient.kcal ?? null,
      protein: ingredient.protein ?? null,
      fat: ingredient.fat ?? null,
      carbs: ingredient.carbs ?? null,
    })),
    recipe.servings,
  )
  const kcal = totals.portion.kcal
  return totals.complete && kcal !== null && kcal > 0 ? kcal : null
}

function productEntryKcal(
  entry: MealPlanProductEntry,
  products: ReadonlyMap<string, Product>,
): number | null {
  const product = products.get(entry.product.id)
  if (!product) return null
  const unit: ProductUnit = entry.unit ?? entry.product.defaultUnit
  const kcal = productQuantityKcal(product, entry.quantity, unit)
  return kcal !== null && kcal > 0 ? kcal : null
}

function finishAmount(amount: string, factor: number, scaled: boolean): string {
  return scaled ? scaleAmount(amount, factor) : amount.trim()
}

function row(
  entry: MealPlanEntry,
  name: string,
  amount: string,
  category: string,
  scaled: boolean,
): ScaledPlanIngredientRow {
  return {
    name,
    amount,
    category: category.trim() || DEFAULT_INGREDIENT_CATEGORY,
    date: entry.date,
    slot: entry.slot,
    scaled,
  }
}

export function groupEntriesBySlot(
  entries: readonly MealPlanEntry[],
): { date: string; slot: MealSlot; entries: MealPlanEntry[] }[] {
  const groups: { date: string; slot: MealSlot; entries: MealPlanEntry[] }[] = []
  for (const entry of entries) {
    const last = groups[groups.length - 1]
    if (last && last.date === entry.date && last.slot === entry.slot) {
      last.entries.push(entry)
      continue
    }
    groups.push({ date: entry.date, slot: entry.slot, entries: [entry] })
  }
  return groups
}
