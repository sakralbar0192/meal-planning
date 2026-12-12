import { Inject, Injectable } from '@nestjs/common'
import { notFound } from '../common/api-error'
import { createRecipe, updateRecipeFromDraft, type Recipe } from './recipe'
import { parseRecipeListQuery } from './recipe-list-query'
import { parseRecipeDraft } from './recipe-validation'
import { RECIPES_STORE, type RecipeListPage, type RecipesStore } from './recipes-store'

@Injectable()
export class RecipesService {
  constructor(@Inject(RECIPES_STORE) private readonly store: RecipesStore) {}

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
    const recipe = createRecipe(draft, crypto.randomUUID())
    return this.store.insert(recipe)
  }

  async update(id: string, body: unknown): Promise<Recipe> {
    const existing = await this.store.findById(id)
    if (!existing) {
      throw notFound('Рецепт не найден')
    }
    const draft = parseRecipeDraft(body)
    const updated = updateRecipeFromDraft(existing, draft)
    const saved = await this.store.replace(id, updated)
    if (!saved) {
      throw notFound('Рецепт не найден')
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
}
