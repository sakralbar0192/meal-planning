import { Injectable } from '@nestjs/common'
import { copyRecipe, type Recipe } from './recipe'
import { sampleRecipes } from './sample-recipes'

@Injectable()
export class InMemoryRecipesStore {
  private readonly recipes: Recipe[] = sampleRecipes.map(copyRecipe)

  list(): Recipe[] {
    return this.recipes.map(copyRecipe)
  }

  findById(id: string): Recipe | undefined {
    const recipe = this.recipes.find((item) => item.id === id)
    return recipe ? copyRecipe(recipe) : undefined
  }

  insert(recipe: Recipe): Recipe {
    const saved = copyRecipe(recipe)
    this.recipes.unshift(saved)
    return copyRecipe(saved)
  }

  replace(id: string, recipe: Recipe): Recipe | undefined {
    const index = this.recipes.findIndex((item) => item.id === id)
    if (index === -1) return undefined
    const saved = copyRecipe(recipe)
    this.recipes.splice(index, 1, saved)
    return copyRecipe(saved)
  }

  remove(id: string): boolean {
    const index = this.recipes.findIndex((item) => item.id === id)
    if (index === -1) return false
    this.recipes.splice(index, 1)
    return true
  }
}
