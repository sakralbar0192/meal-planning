import { reactive } from 'vue'
import { createRecipe, removeRecipe, updateRecipeFromDraft } from './recipe.ts'
import type { Recipe, RecipeDraft } from './recipe.ts'
import { sampleRecipes } from './sample-recipes.ts'

function copyRecipe(recipe: Recipe): Recipe {
  return {
    ...recipe,
    ingredients: recipe.ingredients.map((ingredient) => ({ ...ingredient })),
    steps: recipe.steps.map((step) => ({ ...step })),
  }
}

export const recipeCollection = reactive<Recipe[]>(sampleRecipes.map(copyRecipe))

export function addRecipe(draft: RecipeDraft): Recipe {
  const recipe = createRecipe(draft, crypto.randomUUID())
  recipeCollection.unshift(recipe)
  return recipe
}

export function updateRecipe(id: string, draft: RecipeDraft): Recipe | undefined {
  const index = recipeCollection.findIndex((recipe) => recipe.id === id)
  if (index === -1) return undefined
  const updated = updateRecipeFromDraft(recipeCollection[index], draft)
  recipeCollection.splice(index, 1, updated)
  return updated
}

export function deleteRecipe(id: string): void {
  const next = removeRecipe(recipeCollection, id)
  recipeCollection.splice(0, recipeCollection.length, ...next)
}
