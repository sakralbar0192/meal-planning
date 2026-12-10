import { Injectable } from '@nestjs/common'
import { notFound } from '../common/api-error'
import { createRecipe, updateRecipeFromDraft, type Recipe } from './recipe'
import { parseRecipeDraft } from './recipe-validation'
import { InMemoryRecipesStore } from './recipes.store'

@Injectable()
export class RecipesService {
  constructor(private readonly store: InMemoryRecipesStore) {}

  list(): Recipe[] {
    return this.store.list()
  }

  get(id: string): Recipe {
    const recipe = this.store.findById(id)
    if (!recipe) {
      throw notFound('Рецепт не найден')
    }
    return recipe
  }

  create(body: unknown): Recipe {
    const draft = parseRecipeDraft(body)
    const recipe = createRecipe(draft, crypto.randomUUID())
    return this.store.insert(recipe)
  }

  update(id: string, body: unknown): Recipe {
    const existing = this.store.findById(id)
    if (!existing) {
      throw notFound('Рецепт не найден')
    }
    const draft = parseRecipeDraft(body)
    const updated = updateRecipeFromDraft(existing, draft)
    const saved = this.store.replace(id, updated)
    if (!saved) {
      throw notFound('Рецепт не найден')
    }
    return saved
  }

  remove(id: string): void {
    if (!this.store.remove(id)) {
      throw notFound('Рецепт не найден')
    }
  }
}
