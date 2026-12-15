import type { IngredientAiRunRecord } from '../ingredient-ai/ingredient-enrichment'
import type { Recipe } from './recipe'

export const RECIPES_STORE = Symbol('RECIPES_STORE')

export type RecipeListQuery = {
  q: string
  page: number
  pageSize: number
}

export type RecipeListPage = {
  items: Recipe[]
  total: number
  page: number
  pageSize: number
}

export interface RecipesStore {
  list(query: RecipeListQuery): Promise<RecipeListPage>
  findById(id: string): Promise<Recipe | undefined>
  insert(recipe: Recipe): Promise<Recipe>
  replace(id: string, recipe: Recipe): Promise<Recipe | undefined>
  remove(id: string): Promise<boolean>
  listIngredientNames(): Promise<string[]>
  listUnits(): Promise<string[]>
  listIngredientNamesByCategory(): Promise<Map<string, string[]>>
  insertAiRun(run: IngredientAiRunRecord): Promise<void>
}
