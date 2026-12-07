import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  createRecipe,
  deleteConfirmText,
  findRecipe,
  removeRecipe,
  updateRecipeMeta,
} from './recipe.ts'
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

const soup: Recipe = {
  id: 'soup',
  title: 'Куриный суп с лапшой',
  minutes: 50,
  servings: 6,
  description: '',
  ingredients: [],
  steps: [],
}

describe('removeRecipe', () => {
  it('drops the recipe with the given id', () => {
    assert.deepEqual(
      removeRecipe([pasta, soup], 'pasta').map((recipe) => recipe.id),
      ['soup'],
    )
  })

  it('keeps the list when the id is absent', () => {
    assert.deepEqual(
      removeRecipe([pasta], 'omelette').map((recipe) => recipe.id),
      ['pasta'],
    )
  })
})

describe('deleteConfirmText', () => {
  it('quotes the recipe title', () => {
    assert.equal(
      deleteConfirmText(pasta.title),
      '«Паста с томатами и базиликом» будет удалена без возможности восстановления.',
    )
  })
})

describe('createRecipe', () => {
  it('trims the title and description and starts with empty composition', () => {
    assert.deepEqual(
      createRecipe(
        {
          title: '  Омлет  ',
          description: '  На завтрак  ',
          servings: 2,
          minutes: 15,
        },
        'omelette',
      ),
      {
        id: 'omelette',
        title: 'Омлет',
        description: 'На завтрак',
        servings: 2,
        minutes: 15,
        ingredients: [],
        steps: [],
      },
    )
  })
})

describe('updateRecipeMeta', () => {
  it('updates meta fields and keeps composition unchanged', () => {
    const recipe: Recipe = {
      id: 'pasta',
      title: 'Паста',
      minutes: 35,
      servings: 4,
      description: 'Старое',
      ingredients: [{ id: 'i1', name: 'Томаты', amount: '400 г' }],
      steps: [{ id: 's1', text: 'Сварить' }],
    }

    const updated = updateRecipeMeta(recipe, {
      title: '  Паста карбонара  ',
      description: '  Новое  ',
      servings: 2,
      minutes: 25,
    })

    assert.deepEqual(updated, {
      id: 'pasta',
      title: 'Паста карбонара',
      description: 'Новое',
      servings: 2,
      minutes: 25,
      ingredients: recipe.ingredients,
      steps: recipe.steps,
    })
    assert.equal(updated.ingredients, recipe.ingredients)
    assert.equal(updated.steps, recipe.steps)
  })
})
