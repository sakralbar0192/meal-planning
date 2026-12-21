/** Порог детской ветки: возраст строго меньше этого значения. */
export const CHILD_AGE_YEARS = 18

/** Доля суток на три лёгких слота до потолка. */
export const LIGHT_SLOT_SHARE = 0.15

/** Потолок одного лёгкого слота, ккал. */
export const LIGHT_SLOT_CAP_KCAL = 150

export const LIGHT_SLOT_COUNT = 3

export const BREAKFAST_MAIN_SHARE = 0.3
export const LUNCH_MAIN_SHARE = 0.4
export const DINNER_MAIN_SHARE = 0.3

export const ACTIVITY_LEVELS = ['low', 'moderate', 'high', 'very_high'] as const
export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number]

export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  low: 1.2,
  moderate: 1.375,
  high: 1.55,
  very_high: 1.725,
}

export const FAMILY_SEXES = ['m', 'f'] as const
export type FamilySex = (typeof FAMILY_SEXES)[number]

/** Средняя антропометрия взрослого, если нет роста или веса. */
export const AVERAGE_ANTHROPOMETRY: Record<FamilySex, { weightKg: number; heightCm: number }> = {
  m: { weightKg: 70, heightCm: 175 },
  f: { weightKg: 60, heightCm: 165 },
}

/**
 * Заглушка суточной нормы ребёнка, ккал, индекс = полный возраст 0…17.
 * Числа временные: канон публикации ВОЗ будет зафиксирован отдельно.
 */
export const CHILD_DAILY_KCAL_STUB: Record<FamilySex, readonly number[]> = {
  m: [
    650, 950, 1125, 1250, 1350, 1475, 1575, 1700, 1825, 1975, 2150, 2350, 2550, 2775, 3000, 3175,
    3325, 3400,
  ],
  f: [
    600, 850, 1050, 1150, 1250, 1325, 1425, 1550, 1700, 1850, 2000, 2150, 2275, 2375, 2450, 2500,
    2500, 2500,
  ],
}
