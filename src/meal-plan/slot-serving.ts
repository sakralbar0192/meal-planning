import type { FamilyMember } from '../family/family.ts'
import { calcSlotShares, type SlotShareResult } from '../nutrition/slot-share-calc.ts'
import type { Product } from '../products/product.ts'
import { productQuantityKcal } from '../products/product-kcal.ts'
import { formatNutritionNumber } from '../recipes/recipe-nutrition.ts'
import {
  isMainEntry,
  isProductEntry,
  partitionSlotEntries,
  type MealPlanEntry,
  type MealSlot,
} from './meal-plan.ts'

export type SlotServingNutrition = {
  family: readonly FamilyMember[]
  recipePortionKcal: Readonly<Record<string, number | null>>
  recipeServings: Readonly<Record<string, number>>
  products: Readonly<Record<string, Product>>
}

export function slotGoalsLine(family: readonly FamilyMember[], slot: MealSlot): string {
  if (family.length === 0) return ''
  const parts = family.map((member) => `${member.name} T=${member.slotTargets[slot]}`)
  return `${parts.join(' · ')} ккал`
}

export function slotHasEatersMain(entries: readonly MealPlanEntry[]): boolean {
  return entries.some((entry) => isMainEntry(entry) && entry.servingMode === 'eaters')
}

export function slotHasPortionsMain(entries: readonly MealPlanEntry[]): boolean {
  return entries.some((entry) => isMainEntry(entry) && entry.servingMode === 'portions')
}

export function compactMainLabel(entry: MealPlanEntry, base: string): string {
  if (isMainEntry(entry) && entry.servingMode === 'eaters') return `${base} · едоки`
  return base
}

export function sideLineLabel(base: string, kcal: number | null): string {
  if (kcal === null) return base
  return `${base} · ${formatNutritionNumber(kcal)} ккал`
}

export function shareLine(name: string, portions: number): string {
  if (portions === 0) return `${name} · 0 порций`
  return `${name} · ${portions.toFixed(1)} порции`
}

export function cookLine(portions: number): string {
  if (portions === 0) return 'Готовить на 0'
  return `Готовить на ${portions.toFixed(1)}`
}

export function panelShareLine(name: string, portions: number, cook: number): string {
  const share = portions === 0 ? '0' : portions.toFixed(1)
  const cookText = cook === 0 ? '0' : cook.toFixed(1)
  return `${name} · ${share} · готовить на ${cookText}`
}

export function equalShareLine(kcalEach: number, warning = false): string {
  const each = formatNutritionNumber(kcalEach)
  if (warning) return `По ${each} ккал каждому — больше цели слота`
  return `По ${each} ккал каждому из едоков`
}

export function portionsNote(portions: number, recipeServings: number | null): string {
  if (recipeServings === null) return ''
  return `На ${portions} порций · база рецепта ${recipeServings}`
}

export function absoluteSideNote(compactPanel = false): string {
  return compactPanel
    ? 'Количество абсолютное · без режима'
    : 'Количество абсолютное · без режима порций/едоков'
}

export const SLOT_WARNING_TITLE = 'Дополнения перекрывают или превышают цель'

export function slotWarningDetail(
  members: readonly { memberId: string; sidesExceedTarget: boolean }[],
  family: readonly FamilyMember[],
): string {
  const names = members
    .filter((member) => member.sidesExceedTarget)
    .map((member) => family.find((item) => item.id === member.memberId)?.name ?? member.memberId)
    .map(nameGenitive)
  if (names.length === 0) return ''
  return `Остаток на основные: 0 ккал у ${joinNames(names)}`
}

function nameGenitive(name: string): string {
  if (name.endsWith('а')) {
    const prev = name.at(-2) ?? ''
    return `${name.slice(0, -1)}${'гкхжчшщ'.includes(prev) ? 'и' : 'ы'}`
  }
  if (name.endsWith('я')) return `${name.slice(0, -1)}и`
  return name
}

function joinNames(names: readonly string[]): string {
  if (names.length === 1) return names[0]!
  if (names.length === 2) return `${names[0]} и ${names[1]}`
  return `${names.slice(0, -1).join(', ')} и ${names[names.length - 1]}`
}

export function entryKcal(entry: MealPlanEntry, nutrition: SlotServingNutrition): number | null {
  if (entry.kind === 'recipe') {
    const kcal = nutrition.recipePortionKcal[entry.recipe.id]
    return kcal !== undefined && kcal !== null && kcal > 0 ? kcal : null
  }
  if (!isProductEntry(entry)) return null
  const product = nutrition.products[entry.product.id]
  if (!product) return null
  const unit = entry.unit ?? entry.product.defaultUnit
  const kcal = productQuantityKcal(product, entry.quantity, unit)
  return kcal !== null && kcal > 0 ? kcal : null
}

export function tryCalcSlotShares(
  entries: readonly MealPlanEntry[],
  slot: MealSlot,
  nutrition: SlotServingNutrition,
): SlotShareResult | null {
  const { mains, sides } = partitionSlotEntries([...entries])
  if (mains.length === 0) return null

  const shareMains = []
  for (const main of mains) {
    if (!isMainEntry(main)) return null
    const kcalPerPortion = entryKcal(main, nutrition)
    if (kcalPerPortion === null) return null
    if (main.servingMode === 'portions') {
      shareMains.push({
        id: main.id,
        kcalPerPortion,
        servingMode: 'portions' as const,
        portions: main.portions,
      })
    } else {
      shareMains.push({
        id: main.id,
        kcalPerPortion,
        servingMode: 'eaters' as const,
        eaterMemberIds: [...main.eaterMemberIds],
      })
    }
  }

  let sidesKcal = 0
  for (const side of sides) {
    const kcal = entryKcal(side, nutrition)
    if (kcal === null) return null
    sidesKcal += kcal
  }

  const targets = nutrition.family.map((member) => ({
    memberId: member.id,
    slotTargetKcal: member.slotTargets[slot],
  }))

  try {
    return calcSlotShares({ targets, mains: shareMains, sidesKcal })
  } catch {
    return null
  }
}

export function nextEaterIds(
  current: readonly string[],
  memberId: string,
  familyIds: readonly string[],
): string[] | null {
  const selected = new Set(current)
  if (selected.has(memberId)) selected.delete(memberId)
  else selected.add(memberId)
  if (selected.size === 0) return null
  return familyIds.filter((id) => selected.has(id))
}

export function defaultEaterIds(family: readonly FamilyMember[]): string[] {
  return family.map((member) => member.id)
}
