import type { Recipe } from './recipe'

export const RECIPES_STORE = Symbol('RECIPES_STORE')

export interface RecipesStore {
  list(): Promise<Recipe[]>
  findById(id: string): Promise<Recipe | undefined>
  insert(recipe: Recipe): Promise<Recipe>
  replace(id: string, recipe: Recipe): Promise<Recipe | undefined>
  remove(id: string): Promise<boolean>
}
