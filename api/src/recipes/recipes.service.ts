import { Inject, Injectable } from '@nestjs/common'
import { badRequest, notFound } from '../common/api-error'
import { createRecipe, updateRecipeFromDraft, type Recipe } from './recipe'
import { parseRecipeDraft } from './recipe-validation'
import {
  RECIPES_STORE,
  type RecipeListPage,
  type RecipeListQuery,
  type RecipesStore,
} from './recipes-store'

const DEFAULT_PAGE = 1
const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 100

@Injectable()
export class RecipesService {
  constructor(@Inject(RECIPES_STORE) private readonly store: RecipesStore) {}

  list(raw: Record<string, string | undefined>): Promise<RecipeListPage> {
    return this.store.list(parseListQuery(raw))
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

function parseListQuery(raw: Record<string, string | undefined>): RecipeListQuery {
  const q = (raw.q ?? '').trim()
  const page = parsePositiveInt(raw.page, DEFAULT_PAGE, 'page')
  const pageSize = parsePositiveInt(raw.pageSize, DEFAULT_PAGE_SIZE, 'pageSize')
  if (pageSize > MAX_PAGE_SIZE) {
    throw badRequest(`pageSize не больше ${MAX_PAGE_SIZE}`)
  }
  return { q, page, pageSize }
}

function parsePositiveInt(raw: string | undefined, fallback: number, field: string): number {
  if (raw === undefined || raw.trim() === '') return fallback
  if (!/^\d+$/.test(raw.trim())) {
    throw badRequest(`${field} должно быть целым числом`)
  }
  const value = Number(raw)
  if (value < 1) {
    throw badRequest(`${field} должно быть не меньше 1`)
  }
  return value
}
