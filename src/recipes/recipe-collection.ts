import { reactive } from 'vue'
import { removeRecipe } from './recipe.ts'
import type { Recipe } from './recipe.ts'
import { sampleRecipes } from './sample-recipes.ts'

function copyRecipe(recipe: Recipe): Recipe {
  return {
    ...recipe,
    ingredients: recipe.ingredients.map((ingredient) => ({ ...ingredient })),
    steps: recipe.steps.map((step) => ({ ...step })),
  }
}

export const recipeCollection = reactive<Recipe[]>(sampleRecipes.map(copyRecipe))

export function deleteRecipe(id: string): void {
  const next = removeRecipe(recipeCollection, id)
  recipeCollection.splice(0, recipeCollection.length, ...next)
}
