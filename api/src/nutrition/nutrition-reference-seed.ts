import { normalizeIngredientName } from '../recipes/recipe-amount'
import type { NutritionMacros } from './nutrition'

export type NutritionReferenceEntry = {
  name: string
  macros: NutritionMacros & {
    kcal: number
    protein: number
    fat: number
    carbs: number
  }
}

/** Per 100 g. Coverage = unique ingredients from sample-recipes. */
export const NUTRITION_REFERENCE_SEED: readonly NutritionReferenceEntry[] = [
  { name: 'Паста', macros: { kcal: 350, protein: 12, fat: 1.5, carbs: 72 } },
  { name: 'Помидоры', macros: { kcal: 18, protein: 0.9, fat: 0.2, carbs: 3.9 } },
  { name: 'Базилик', macros: { kcal: 23, protein: 3.2, fat: 0.6, carbs: 2.7 } },
  { name: 'Чеснок', macros: { kcal: 149, protein: 6.4, fat: 0.5, carbs: 33 } },
  { name: 'Курица', macros: { kcal: 190, protein: 18, fat: 12, carbs: 0 } },
  { name: 'Лапша', macros: { kcal: 350, protein: 12, fat: 1.5, carbs: 71 } },
  { name: 'Морковь', macros: { kcal: 41, protein: 0.9, fat: 0.2, carbs: 10 } },
  { name: 'Лук', macros: { kcal: 40, protein: 1.1, fat: 0.1, carbs: 9 } },
  { name: 'Яйца', macros: { kcal: 157, protein: 12.7, fat: 11.5, carbs: 0.7 } },
  { name: 'Молоко', macros: { kcal: 52, protein: 2.8, fat: 2.5, carbs: 4.7 } },
  { name: 'Перец болгарский', macros: { kcal: 27, protein: 1, fat: 0.3, carbs: 6 } },
  { name: 'Огурцы', macros: { kcal: 15, protein: 0.7, fat: 0.1, carbs: 3.6 } },
  { name: 'Сыр фета', macros: { kcal: 264, protein: 14, fat: 21, carbs: 4 } },
  { name: 'Оливки', macros: { kcal: 115, protein: 0.8, fat: 11, carbs: 6 } },
]

const SEED_BY_NAME = new Map(
  NUTRITION_REFERENCE_SEED.map((entry) => [normalizeIngredientName(entry.name), entry.macros]),
)

export function lookupNutritionReference(name: string): NutritionMacros | null {
  const macros = SEED_BY_NAME.get(normalizeIngredientName(name))
  return macros ? { ...macros } : null
}
