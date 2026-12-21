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

export type MacroKey = keyof NutritionMacros

export type MacroInputs = Record<MacroKey, string>

export type NutritionViewKind = 'empty' | 'manual' | 'reference' | 'ai' | 'failed'

export type SourceBadgeKind = 'manual' | 'reference' | 'ai'

export const MACRO_FIELDS: { key: MacroKey; label: string }[] = [
  { key: 'kcal', label: 'К, ккал' },
  { key: 'protein', label: 'Б, г' },
  { key: 'fat', label: 'Ж, г' },
  { key: 'carbs', label: 'У, г' },
]

export const NUTRITION_HINTS: Record<NutritionViewKind, string> = {
  empty: 'Можно сохранить без КБЖУ — сервер дозаполнит справочником, затем AI.',
  manual: 'Необязательно. Если пусто — дополним по справочнику или AI.',
  reference: 'КБЖУ из справочника. Если поправите вручную — источник станет «Ручной».',
  ai: 'Оценка AI — можно поправить вручную; ручной ввод не перезапишем.',
  failed: 'Оценка не удалась. Заполните вручную или повторите позже.',
}

export const MACRO_INVALID_TEXT = 'КБЖУ должно быть числом не меньше нуля'

export function emptyMacros(): NutritionMacros {
  return { kcal: null, protein: null, fat: null, carbs: null }
}

export function emptyMacroInputs(): MacroInputs {
  return { kcal: '', protein: '', fat: '', carbs: '' }
}

export function formatMacro(value: number | null): string {
  return value === null ? '' : String(value)
}

export function macroInputsFromMacros(macros: NutritionMacros): MacroInputs {
  return {
    kcal: formatMacro(macros.kcal),
    protein: formatMacro(macros.protein),
    fat: formatMacro(macros.fat),
    carbs: formatMacro(macros.carbs),
  }
}

export function parseMacroInput(raw: string): number | null | undefined {
  const trimmed = raw.trim().replace(',', '.')
  if (trimmed === '' || trimmed === '—' || trimmed === '-') return null
  if (!/^\d+(\.\d+)?$/.test(trimmed)) return undefined
  const value = Number(trimmed)
  if (!Number.isFinite(value) || value < 0) return undefined
  return value
}

export function parseMacroInputs(inputs: MacroInputs): NutritionMacros | null {
  const kcal = parseMacroInput(inputs.kcal)
  const protein = parseMacroInput(inputs.protein)
  const fat = parseMacroInput(inputs.fat)
  const carbs = parseMacroInput(inputs.carbs)
  if (kcal === undefined || protein === undefined || fat === undefined || carbs === undefined) {
    return null
  }
  return { kcal, protein, fat, carbs }
}

export function hasAnyMacro(macros: NutritionMacros): boolean {
  return (
    macros.kcal !== null || macros.protein !== null || macros.fat !== null || macros.carbs !== null
  )
}

export function macrosEqual(left: NutritionMacros, right: NutritionMacros): boolean {
  return (
    left.kcal === right.kcal &&
    left.protein === right.protein &&
    left.fat === right.fat &&
    left.carbs === right.carbs
  )
}

export function nutritionView(options: {
  inputs: MacroInputs
  saved: NutritionMacros | null
  savedSource: NutritionSource | null
}): NutritionViewKind {
  const parsed = parseMacroInputs(options.inputs)
  if (parsed === null) return 'manual'
  const dirty = options.saved === null || !macrosEqual(parsed, options.saved)

  if (dirty) return hasAnyMacro(parsed) ? 'manual' : 'empty'
  if (options.savedSource === 'reference_ru') return 'reference'
  if (options.savedSource === 'ai') return 'ai'
  if (options.savedSource === 'manual' || hasAnyMacro(parsed)) return 'manual'
  return 'failed'
}

export function nutritionStatusLabel(kind: NutritionViewKind): string {
  if (kind === 'empty') return 'дополним сами'
  if (kind === 'failed') return 'не удалось'
  return ''
}

export function badgeSource(kind: NutritionViewKind): SourceBadgeKind | null {
  if (kind === 'manual' || kind === 'reference' || kind === 'ai') return kind
  return null
}
