import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { findRecipe } from './recipe.ts'
import type { Recipe } from './recipe.ts'

const pasta: Recipe = {
  id: 'pasta',
  title: 'Паста с томатами и базиликом',
  minutes: 35,
  servings: 4,
  description: '',
  ingredients: [],
  steps: [],
}

describe('findRecipe', () => {
  it('returns the recipe with the given id', () => {
    assert.equal(findRecipe([pasta], 'pasta'), pasta)
  })

  it('returns undefined when the id is absent', () => {
    assert.equal(findRecipe([pasta], 'soup'), undefined)
  })
})
