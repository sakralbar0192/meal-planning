import { badRequest } from '../common/api-error'
import {
  isMainEntry,
  type MealPlanEntry,
  type MealPlanEntryPatch,
  type MealPlanMainServing,
} from './meal-plan'

export function defaultMainServing(portions: number): MealPlanMainServing {
  return { servingMode: 'portions', portions }
}

export function servingFromEntry(entry: MealPlanEntry): MealPlanMainServing | null {
  if (!isMainEntry(entry)) {
    return null
  }
  if (entry.servingMode === 'eaters') {
    return { servingMode: 'eaters', eaterMemberIds: [...entry.eaterMemberIds] }
  }
  return { servingMode: 'portions', portions: entry.portions }
}

export function hasServingPatch(patch: MealPlanEntryPatch): boolean {
  return (
    patch.servingMode !== undefined ||
    patch.portions !== undefined ||
    patch.eaterMemberIds !== undefined
  )
}

export function nextMainServing(
  current: MealPlanMainServing | null,
  patch: MealPlanEntryPatch,
  fallbackPortions: number,
): MealPlanMainServing {
  if (!hasServingPatch(patch)) {
    return current ?? defaultMainServing(fallbackPortions)
  }

  const mode = patch.servingMode ?? current?.servingMode
  if (mode === undefined) {
    throw badRequest('Укажите servingMode: portions или eaters')
  }

  if (mode === 'portions') {
    if (patch.eaterMemberIds !== undefined) {
      throw badRequest('Для режима portions не указывайте eaterMemberIds')
    }
    const portions =
      patch.portions ?? (current?.servingMode === 'portions' ? current.portions : fallbackPortions)
    return { servingMode: 'portions', portions }
  }

  if (patch.portions !== undefined) {
    throw badRequest('Для режима eaters не указывайте portions')
  }
  const eaterMemberIds =
    patch.eaterMemberIds ?? (current?.servingMode === 'eaters' ? current.eaterMemberIds : undefined)
  if (eaterMemberIds === undefined) {
    throw badRequest('Укажите eaterMemberIds')
  }
  return { servingMode: 'eaters', eaterMemberIds: [...eaterMemberIds] }
}
