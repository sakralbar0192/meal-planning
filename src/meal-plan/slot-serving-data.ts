import { reactive } from 'vue'
import { listFamilyMembers } from '../family/family-api.ts'
import type { FamilyMember } from '../family/family.ts'
import type { Product } from '../products/product.ts'
import { getProduct } from '../products/products-api.ts'
import { calcRecipeNutrition } from '../recipes/recipe-nutrition.ts'
import { getRecipe } from '../recipes/recipes-api.ts'
import type { MealPlanEntry } from './meal-plan.ts'
import type { SlotServingNutrition } from './slot-serving.ts'

type SlotServingDataState = {
  family: FamilyMember[]
  recipePortionKcal: Record<string, number | null>
  recipeServings: Record<string, number>
  products: Record<string, Product>
}

export const slotServingData = reactive<SlotServingDataState>({
  family: [],
  recipePortionKcal: {},
  recipeServings: {},
  products: {},
})

let loadSequence = 0

export function slotServingNutrition(): SlotServingNutrition {
  return {
    family: slotServingData.family,
    recipePortionKcal: slotServingData.recipePortionKcal,
    recipeServings: slotServingData.recipeServings,
    products: slotServingData.products,
  }
}

export async function loadSlotServingData(entries: readonly MealPlanEntry[]): Promise<void> {
  const sequence = ++loadSequence
  const recipeIds = [
    ...new Set(entries.filter((entry) => entry.kind === 'recipe').map((entry) => entry.recipe.id)),
  ]
  const productIds = [
    ...new Set(
      entries.filter((entry) => entry.kind === 'product').map((entry) => entry.product.id),
    ),
  ]

  const [family, recipes, products] = await Promise.all([
    listFamilyMembers().catch(() => slotServingData.family),
    Promise.all(recipeIds.map((id) => loadRecipeKcal(id))),
    Promise.all(productIds.map((id) => loadProduct(id))),
  ])
  if (sequence !== loadSequence) return

  slotServingData.family = family
  const recipePortionKcal: Record<string, number | null> = { ...slotServingData.recipePortionKcal }
  const recipeServings: Record<string, number> = { ...slotServingData.recipeServings }
  for (const [id, kcal, servings] of recipes) {
    recipePortionKcal[id] = kcal
    if (servings !== null) recipeServings[id] = servings
  }
  slotServingData.recipePortionKcal = recipePortionKcal
  slotServingData.recipeServings = recipeServings

  const nextProducts: Record<string, Product> = { ...slotServingData.products }
  for (const product of products) {
    if (product) nextProducts[product.id] = product
  }
  slotServingData.products = nextProducts
}

async function loadRecipeKcal(id: string): Promise<[string, number | null, number | null]> {
  try {
    const recipe = await getRecipe(id)
    const totals = calcRecipeNutrition(recipe.ingredients, recipe.servings)
    const kcal = totals.portion.kcal
    const servings = recipe.servings
    if (!totals.complete || kcal === null || !(kcal > 0)) return [id, null, servings]
    return [id, kcal, servings]
  } catch {
    return [
      id,
      slotServingData.recipePortionKcal[id] ?? null,
      slotServingData.recipeServings[id] ?? null,
    ]
  }
}

async function loadProduct(id: string): Promise<Product | null> {
  try {
    return await getProduct(id)
  } catch {
    return slotServingData.products[id] ?? null
  }
}
