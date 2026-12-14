import { reactive } from 'vue'
import type { Recipe, RecipeDraft } from './recipe.ts'
import {
  createRecipe as createRecipeRequest,
  deleteRecipe as deleteRecipeRequest,
  listRecipes,
  updateRecipe as updateRecipeRequest,
} from './recipes-api.ts'

export const DEFAULT_PAGE_SIZE = 20

type RecipeCollectionState = {
  items: Recipe[]
  total: number
  page: number
  pageSize: number
  q: string
  loading: boolean
  error: string
}

export const recipeCollection = reactive<RecipeCollectionState>({
  items: [],
  total: 0,
  page: 1,
  pageSize: DEFAULT_PAGE_SIZE,
  q: '',
  loading: false,
  error: '',
})

let loadSequence = 0

export async function loadRecipes(
  options: { q?: string; page?: number; pageSize?: number } = {},
): Promise<void> {
  const q = options.q ?? recipeCollection.q
  const page = options.page ?? recipeCollection.page
  const pageSize = options.pageSize ?? recipeCollection.pageSize
  const sequence = ++loadSequence
  recipeCollection.loading = true
  recipeCollection.error = ''
  try {
    const result = await listRecipes({
      q,
      page,
      pageSize,
    })
    if (sequence !== loadSequence) return
    if (result.items.length === 0 && result.total > 0 && result.page > 1) {
      const lastPage = Math.max(1, Math.ceil(result.total / result.pageSize))
      await loadRecipes({ q, page: lastPage, pageSize })
      return
    }
    recipeCollection.items.splice(0, recipeCollection.items.length, ...result.items)
    recipeCollection.total = result.total
    recipeCollection.page = result.page
    recipeCollection.pageSize = result.pageSize
    recipeCollection.q = q
  } catch (error) {
    if (sequence !== loadSequence) return
    recipeCollection.error = errorMessage(error)
    throw error
  } finally {
    if (sequence === loadSequence) recipeCollection.loading = false
  }
}

export async function addRecipe(draft: RecipeDraft): Promise<Recipe> {
  const created = await createRecipeRequest(draft)
  await loadRecipes({ page: 1 }).catch(() => undefined)
  return created
}

export async function updateRecipe(id: string, draft: RecipeDraft): Promise<Recipe> {
  const updated = await updateRecipeRequest(id, draft)
  const index = recipeCollection.items.findIndex((recipe) => recipe.id === id)
  if (index !== -1) recipeCollection.items.splice(index, 1, updated)
  return updated
}

export async function deleteRecipe(id: string): Promise<void> {
  await deleteRecipeRequest(id)
  const page =
    recipeCollection.items.length === 1 && recipeCollection.page > 1
      ? recipeCollection.page - 1
      : recipeCollection.page
  await loadRecipes({ page }).catch(() => undefined)
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim() !== '') return error.message
  return 'Не удалось загрузить рецепты'
}
