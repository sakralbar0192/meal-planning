import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { IngredientEnrichmentService } from '../ingredient-ai/ingredient-enrichment'
import { NutritionAutofillService } from '../nutrition/nutrition-autofill'
import type { NutritionAiService } from '../nutrition/nutrition-ai'
import { copyRecipe, type Recipe } from './recipe'
import type { RecipeListPage, RecipeListQuery, RecipesStore } from './recipes-store'
import { RecipesService } from './recipes.service'
import type { IngredientAiRunRecord } from '../ingredient-ai/ingredient-enrichment'

class MemoryRecipesStore implements RecipesStore {
  private readonly recipes = new Map<string, Recipe>()

  async list(_query: RecipeListQuery): Promise<RecipeListPage> {
    const items = [...this.recipes.values()].map((recipe) => copyRecipe(recipe))
    return { items, total: items.length, page: 1, pageSize: items.length }
  }

  async findById(id: string): Promise<Recipe | undefined> {
    const recipe = this.recipes.get(id)
    return recipe ? copyRecipe(recipe) : undefined
  }

  async insert(recipe: Recipe): Promise<Recipe> {
    this.recipes.set(recipe.id, copyRecipe(recipe))
    return copyRecipe(recipe)
  }

  async replace(id: string, recipe: Recipe): Promise<Recipe | undefined> {
    if (!this.recipes.has(id)) return undefined
    this.recipes.set(id, copyRecipe(recipe))
    return copyRecipe(recipe)
  }

  async remove(id: string): Promise<boolean> {
    return this.recipes.delete(id)
  }

  async listIngredientNames(): Promise<string[]> {
    return []
  }

  async listUnits(): Promise<string[]> {
    return []
  }

  async listIngredientNamesByCategory(): Promise<Map<string, string[]>> {
    return new Map()
  }

  async insertAiRun(_run: IngredientAiRunRecord): Promise<void> {}
}

function recipeDraft(name: string, extra: Record<string, unknown> = {}) {
  return {
    title: 'Тест',
    minutes: 10,
    servings: 2,
    ingredients: [{ id: 'i1', name, amount: '100 г', ...extra }],
    steps: [{ id: 's1', text: 'Смешать' }],
  }
}

function serviceWithAi(estimate: NutritionAiService['estimatePer100g']): RecipesService {
  const autofill = new NutritionAutofillService({
    estimatePer100g: estimate,
  } as NutritionAiService)
  return new RecipesService(new MemoryRecipesStore(), new IngredientEnrichmentService(), autofill)
}

describe('RecipesService nutrition autofill', () => {
  it('fills a sample ingredient from the reference catalog after save', async () => {
    const previous = process.env.GIGACHAT_CREDENTIALS
    delete process.env.GIGACHAT_CREDENTIALS
    try {
      const service = serviceWithAi(async () => {
        throw new Error('AI should not run on reference hit')
      })
      const created = await service.create(recipeDraft('Помидоры'))
      assert.equal(created.ingredients[0]?.nutritionSource, 'reference_ru')
      assert.equal(created.ingredients[0]?.kcal, 18)

      const updated = await service.update(created.id, {
        title: created.title,
        minutes: created.minutes,
        servings: created.servings,
        ingredients: created.ingredients.map((ingredient) => ({ ...ingredient })),
        steps: created.steps,
      })
      assert.equal(updated.ingredients[0]?.nutritionSource, 'reference_ru')
      assert.equal(updated.ingredients[0]?.kcal, 18)
    } finally {
      if (previous === undefined) delete process.env.GIGACHAT_CREDENTIALS
      else process.env.GIGACHAT_CREDENTIALS = previous
    }
  })

  it('does not overwrite client macros on recipe save', async () => {
    const previous = process.env.GIGACHAT_CREDENTIALS
    delete process.env.GIGACHAT_CREDENTIALS
    try {
      const service = serviceWithAi(async () => ({
        kcal: 1,
        protein: 1,
        fat: 1,
        carbs: 1,
      }))
      const created = await service.create(
        recipeDraft('Помидоры', { kcal: 22, protein: 1, fat: 0.3, carbs: 4 }),
      )
      assert.equal(created.ingredients[0]?.nutritionSource, 'manual')
      assert.equal(created.ingredients[0]?.kcal, 22)
    } finally {
      if (previous === undefined) delete process.env.GIGACHAT_CREDENTIALS
      else process.env.GIGACHAT_CREDENTIALS = previous
    }
  })

  it('keeps client amountGrams on recipe save', async () => {
    const previous = process.env.GIGACHAT_CREDENTIALS
    delete process.env.GIGACHAT_CREDENTIALS
    try {
      const service = serviceWithAi(async () => null)
      const created = await service.create(recipeDraft('Помидоры', { amountGrams: 180 }))
      assert.equal(created.ingredients[0]?.amountGrams, 180)

      const updated = await service.update(created.id, {
        title: created.title,
        minutes: created.minutes,
        servings: created.servings,
        ingredients: created.ingredients.map((ingredient) => ({
          ...ingredient,
          amountGrams: 90,
        })),
        steps: created.steps,
      })
      assert.equal(updated.ingredients[0]?.amountGrams, 90)
    } finally {
      if (previous === undefined) delete process.env.GIGACHAT_CREDENTIALS
      else process.env.GIGACHAT_CREDENTIALS = previous
    }
  })

  it('falls back to AI when the catalog misses the name', async () => {
    const previous = process.env.GIGACHAT_CREDENTIALS
    delete process.env.GIGACHAT_CREDENTIALS
    try {
      const service = serviceWithAi(async () => ({
        kcal: 90,
        protein: 3,
        fat: 2,
        carbs: 12,
      }))
      const created = await service.create(recipeDraft('Хлеб домашний'))
      assert.equal(created.ingredients[0]?.nutritionSource, 'ai')
      assert.equal(created.ingredients[0]?.kcal, 90)
    } finally {
      if (previous === undefined) delete process.env.GIGACHAT_CREDENTIALS
      else process.env.GIGACHAT_CREDENTIALS = previous
    }
  })
})
