export const NUTRITION_SOURCES = ['manual', 'reference_ru', 'ai'] as const
export type NutritionSource = (typeof NUTRITION_SOURCES)[number]

export const NUTRITION_BASES = ['per100g', 'perServing'] as const
export type NutritionBasis = (typeof NUTRITION_BASES)[number]

export type NutritionMacros = {
  kcal: number | null
  protein: number | null
  fat: number | null
  carbs: number | null
}

export function isNutritionSource(value: string): value is NutritionSource {
  return (NUTRITION_SOURCES as readonly string[]).includes(value)
}

export function isNutritionBasis(value: string): value is NutritionBasis {
  return (NUTRITION_BASES as readonly string[]).includes(value)
}

export function hasAnyMacro(macros: NutritionMacros): boolean {
  return (
    macros.kcal !== null || macros.protein !== null || macros.fat !== null || macros.carbs !== null
  )
}

export function manualSourceIfMacros(macros: NutritionMacros): NutritionSource | null {
  return hasAnyMacro(macros) ? 'manual' : null
}

export function emptyMacros(): NutritionMacros {
  return { kcal: null, protein: null, fat: null, carbs: null }
}
