export const INGREDIENT_CATEGORIES = [
  'Овощи',
  'Фрукты',
  'Молочное',
  'Бакалея',
  'Мясо',
  'Рыба',
  'Специи',
  'Напитки',
  'Прочее',
] as const

export type IngredientCategory = (typeof INGREDIENT_CATEGORIES)[number]

export const DEFAULT_INGREDIENT_CATEGORY: IngredientCategory = 'Прочее'

export function normalizeIngredientCategory(value: string | null | undefined): IngredientCategory {
  if (typeof value !== 'string') return DEFAULT_INGREDIENT_CATEGORY
  const trimmed = value.trim()
  if ((INGREDIENT_CATEGORIES as readonly string[]).includes(trimmed)) {
    return trimmed as IngredientCategory
  }
  return DEFAULT_INGREDIENT_CATEGORY
}
