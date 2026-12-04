import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { Recipe } from './recipe.ts'
import { filterByTitle, listStatus, recipeMeta, servingsLabel, timeLabel } from './recipe-list.ts'

function recipe(
  fields: Pick<Recipe, 'id' | 'title' | 'minutes' | 'servings'> & Partial<Recipe>,
): Recipe {
  return { description: '', ingredients: [], steps: [], ...fields }
}

const recipes: readonly Recipe[] = [
  recipe({ id: 'pasta', title: 'Паста с томатами и базиликом', minutes: 35, servings: 4 }),
  recipe({ id: 'soup', title: 'Куриный суп с лапшой', minutes: 50, servings: 6 }),
]

describe('filterByTitle', () => {
  it('returns every recipe when the query is empty or blank', () => {
    assert.deepEqual(
      filterByTitle(recipes, '  ').map((recipe) => recipe.id),
      ['pasta', 'soup'],
    )
  })

  it('matches a title substring without case', () => {
    assert.deepEqual(
      filterByTitle(recipes, '  ПАСТА ').map((recipe) => recipe.id),
      ['pasta'],
    )
  })

  it('returns nothing when the title is absent', () => {
    assert.deepEqual(filterByTitle(recipes, 'борщ'), [])
  })
})

describe('recipeMeta', () => {
  it('inflects servings', () => {
    assert.equal(
      recipeMeta(recipe({ id: 'a', title: 'А', minutes: 10, servings: 1 })),
      '10 мин  ·  1 порция',
    )
    assert.equal(
      recipeMeta(recipe({ id: 'b', title: 'Б', minutes: 15, servings: 2 })),
      '15 мин  ·  2 порции',
    )
    assert.equal(
      recipeMeta(recipe({ id: 'c', title: 'В', minutes: 50, servings: 6 })),
      '50 мин  ·  6 порций',
    )
    assert.equal(
      recipeMeta(recipe({ id: 'd', title: 'Г', minutes: 11, servings: 11 })),
      '11 мин  ·  11 порций',
    )
    assert.equal(
      recipeMeta(recipe({ id: 'e', title: 'Д', minutes: 21, servings: 21 })),
      '21 мин  ·  21 порция',
    )
  })

  it('builds the detail chips from the same labels', () => {
    const item = recipe({ id: 'pasta', title: 'Паста', minutes: 35, servings: 4 })
    assert.equal(timeLabel(item.minutes), '35 мин')
    assert.equal(servingsLabel(item.servings), '4 порции')
    assert.equal(recipeMeta(item), `${timeLabel(item.minutes)}  ·  ${servingsLabel(item.servings)}`)
  })
})

describe('listStatus', () => {
  it('inflects the filled count and adds the desktop tail', () => {
    assert.deepEqual(listStatus(1, '', false), { kind: 'filled', label: '1 рецепт' })
    assert.deepEqual(listStatus(2, '', false), { kind: 'filled', label: '2 рецепта' })
    assert.deepEqual(listStatus(5, '', false), { kind: 'filled', label: '5 рецептов' })
    assert.deepEqual(listStatus(11, '', false), { kind: 'filled', label: '11 рецептов' })
    assert.deepEqual(listStatus(21, '', true), {
      kind: 'filled',
      label: '21 рецепт в семейной коллекции',
    })
  })

  it('describes an empty book only when the query is blank', () => {
    assert.deepEqual(listStatus(0, '   ', false), {
      kind: 'empty',
      label: 'Пока нет рецептов',
      hint: 'Добавьте первый рецепт',
    })
  })

  it('describes a search miss', () => {
    assert.deepEqual(listStatus(0, 'борщ', true), { kind: 'none', label: 'Ничего не найдено' })
  })
})
