import type { Recipe } from './recipe.ts'

export function filterByTitle(recipes: readonly Recipe[], query: string): Recipe[] {
  const needle = query.trim().toLocaleLowerCase('ru')
  if (needle === '') return recipes.slice()
  return recipes.filter((recipe) => recipe.title.toLocaleLowerCase('ru').includes(needle))
}

export function recipeMeta(recipe: Recipe): string {
  const word = plural(recipe.servings, 'порция', 'порции', 'порций')
  return `${recipe.minutes} мин  ·  ${recipe.servings} ${word}`
}

export type RecipeListStatus =
  | { kind: 'filled'; label: string }
  | { kind: 'empty'; label: string; hint: string }
  | { kind: 'none'; label: string }

export function listStatus(matchCount: number, query: string, desktop: boolean): RecipeListStatus {
  if (matchCount === 0 && query.trim() === '') {
    return { kind: 'empty', label: 'Пока нет рецептов', hint: 'Добавьте первый рецепт' }
  }
  if (matchCount === 0) return { kind: 'none', label: 'Ничего не найдено' }

  const word = plural(matchCount, 'рецепт', 'рецепта', 'рецептов')
  const label = desktop ? `${matchCount} ${word} в семейной коллекции` : `${matchCount} ${word}`
  return { kind: 'filled', label }
}

function plural(count: number, one: string, few: string, many: string): string {
  const mod100 = Math.abs(count) % 100
  const mod10 = mod100 % 10
  if (mod100 > 10 && mod100 < 20) return many
  if (mod10 === 1) return one
  if (mod10 >= 2 && mod10 <= 4) return few
  return many
}
