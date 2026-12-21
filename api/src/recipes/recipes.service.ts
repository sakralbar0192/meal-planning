import { Inject, Injectable } from '@nestjs/common'
import { notFound } from '../common/api-error'
import {
  IngredientEnrichmentService,
  type EnrichedIngredient,
  type IngredientAiRunRecord,
} from '../ingredient-ai/ingredient-enrichment'
import { NutritionAutofillService } from '../nutrition/nutrition-autofill'
import { partitionIngredientsForEnrichment } from './ingredient-partition'
import { normalizeIngredientName } from './recipe-amount'
import {
  createRecipe,
  normalizeIngredient,
  updateRecipeFromDraft,
  type Ingredient,
  type Recipe,
} from './recipe'
import { parseRecipeListQuery } from './recipe-list-query'
import { parseRecipeDraft } from './recipe-validation'
import { RECIPES_STORE, type RecipeListPage, type RecipesStore } from './recipes-store'

type ApplyEnrichmentResult = {
  ingredients: Ingredient[]
  run: IngredientAiRunRecord | null
}

@Injectable()
export class RecipesService {
  constructor(
    @Inject(RECIPES_STORE) private readonly store: RecipesStore,
    private readonly enrichment: IngredientEnrichmentService,
    private readonly autofill: NutritionAutofillService,
  ) {}

  list(raw: Record<string, string | undefined>): Promise<RecipeListPage> {
    return this.store.list(parseRecipeListQuery(raw))
  }

  async get(id: string): Promise<Recipe> {
    const recipe = await this.store.findById(id)
    if (!recipe) {
      throw notFound('Рецепт не найден')
    }
    return recipe
  }

  async create(body: unknown): Promise<Recipe> {
    const draft = parseRecipeDraft(body)
    const id = crypto.randomUUID()
    const applied = await this.applyEnrichment(id, [], draft.ingredients)
    const recipe = createRecipe(
      {
        ...draft,
        ingredients: applied.ingredients,
      },
      id,
    )
    const filled = {
      ...recipe,
      ingredients: await this.fillIngredientNutrition(recipe.ingredients),
    }
    const saved = await this.store.insert(filled)
    if (applied.run) {
      await this.store.insertAiRun(applied.run)
    }
    return saved
  }

  async update(id: string, body: unknown): Promise<Recipe> {
    const existing = await this.store.findById(id)
    if (!existing) {
      throw notFound('Рецепт не найден')
    }
    const draft = parseRecipeDraft(body)
    const ingredients = restoreKeptNutritionSources(existing.ingredients, draft.ingredients)
    const applied = await this.applyEnrichment(id, existing.ingredients, ingredients)
    const updated = updateRecipeFromDraft(existing, {
      ...draft,
      ingredients: applied.ingredients,
    })
    const filled = {
      ...updated,
      ingredients: await this.fillIngredientNutrition(updated.ingredients),
    }
    const saved = await this.store.replace(id, filled)
    if (!saved) {
      throw notFound('Рецепт не найден')
    }
    if (applied.run) {
      await this.store.insertAiRun(applied.run)
    }
    return saved
  }

  async remove(id: string): Promise<void> {
    if (!(await this.store.remove(id))) {
      throw notFound('Рецепт не найден')
    }
  }

  listIngredientNames(): Promise<string[]> {
    return this.store.listIngredientNames()
  }

  listUnits(): Promise<string[]> {
    return this.store.listUnits()
  }

  private async applyEnrichment(
    recipeId: string,
    existingIngredients: readonly Ingredient[],
    draftIngredients: readonly Ingredient[],
  ): Promise<ApplyEnrichmentResult> {
    const slots = partitionIngredientsForEnrichment(existingIngredients, draftIngredients)
    const toEnrich = slots.filter((slot) => slot.kind === 'enrich').map((slot) => slot.draft)

    if (toEnrich.length === 0) {
      return {
        ingredients: slots.map((slot) => {
          if (slot.kind !== 'kept') {
            throw new Error('Expected kept slot when enrichment list is empty')
          }
          return slot.ingredient
        }),
        run: null,
      }
    }

    const existingNamesByCategory = await this.store.listIngredientNamesByCategory()
    const enriched = await this.enrichment.enrichIngredients(
      recipeId,
      toEnrich,
      existingNamesByCategory,
    )
    const byId = new Map<string, EnrichedIngredient>(
      enriched.ingredients.map((ingredient) => [ingredient.id, ingredient]),
    )

    const ingredients: Ingredient[] = slots.map((slot) => {
      if (slot.kind === 'kept') {
        return slot.ingredient
      }
      const next = byId.get(slot.draft.id)
      if (!next) {
        throw new Error(`Missing enrichment result for ingredient ${slot.draft.id}`)
      }
      return normalizeIngredient({
        id: next.id,
        name: next.name,
        amount: next.amount,
        category: next.category,
        nameOriginal: next.nameOriginal,
        aiRunId: next.aiRunId,
        kcal: slot.draft.kcal,
        protein: slot.draft.protein,
        fat: slot.draft.fat,
        carbs: slot.draft.carbs,
        nutritionSource: slot.draft.nutritionSource,
        amountGrams: slot.draft.amountGrams,
      })
    })

    return { ingredients, run: enriched.run }
  }

  private async fillIngredientNutrition(ingredients: readonly Ingredient[]): Promise<Ingredient[]> {
    const filled: Ingredient[] = []
    for (const ingredient of ingredients) {
      filled.push(await this.autofill.fillIngredient(ingredient))
    }
    return filled
  }
}

function restoreKeptNutritionSources(
  existing: readonly Ingredient[],
  draft: readonly Ingredient[],
): Ingredient[] {
  const byId = new Map(existing.map((ingredient) => [ingredient.id, ingredient]))
  return draft.map((item) => {
    const previous = byId.get(item.id)
    if (!previous) return item
    if (normalizeIngredientName(previous.name) !== normalizeIngredientName(item.name)) {
      return item
    }
    if (!sameIngredientMacros(previous, item)) return item
    if (previous.nutritionSource === 'reference_ru' || previous.nutritionSource === 'ai') {
      return { ...item, nutritionSource: previous.nutritionSource }
    }
    return item
  })
}

function sameIngredientMacros(left: Ingredient, right: Ingredient): boolean {
  return (
    (left.kcal ?? null) === (right.kcal ?? null) &&
    (left.protein ?? null) === (right.protein ?? null) &&
    (left.fat ?? null) === (right.fat ?? null) &&
    (left.carbs ?? null) === (right.carbs ?? null)
  )
}
