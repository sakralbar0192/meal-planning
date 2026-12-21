import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { sampleRecipes } from '../recipes/sample-recipes'
import { lookupNutritionReference, NUTRITION_REFERENCE_SEED } from './nutrition-reference-seed'

describe('lookupNutritionReference', () => {
  it('finds sample ingredients regardless of case and spacing', () => {
    const hit = lookupNutritionReference('  помидоры  ')
    assert.ok(hit)
    assert.equal(hit?.kcal, 18)
    assert.equal(lookupNutritionReference('Помидоры')?.protein, 0.9)
  })

  it('returns null for unknown names', () => {
    assert.equal(lookupNutritionReference('единорог'), null)
  })

  it('covers every unique sample-recipe ingredient', () => {
    const names = new Set(
      sampleRecipes.flatMap((recipe) => recipe.ingredients.map((ingredient) => ingredient.name)),
    )
    assert.equal(names.size, NUTRITION_REFERENCE_SEED.length)
    for (const name of names) {
      assert.ok(lookupNutritionReference(name), name)
    }
  })
})
