import { reactive } from 'vue'
import type {
  MealPlanEntry,
  MealPlanEntryDraft,
  MealPlanEntryPatch,
  MealPlanEntryRole,
  MealPlanMoveDraft,
  MealSlot,
  PlanView,
} from './meal-plan.ts'
import {
  canEditPlanSlot,
  formatIsoDate,
  isWeekPrevDisabled,
  monthRange,
  parseIsoDate,
  shiftMonth,
  shiftWeek,
  weekRange,
} from './meal-plan.ts'
import {
  createMealPlanEntry,
  deleteMealPlanEntry,
  listMealPlan,
  patchMealPlanEntry,
  patchMealPlanEntryFields,
} from './meal-plan-api.ts'

type MealPlanState = {
  view: PlanView
  anchorDate: string
  selectedDate: string
  entries: MealPlanEntry[]
  loading: boolean
  mutating: boolean
  error: string
}

const today = formatIsoDate(new Date())

export const mealPlanState = reactive<MealPlanState>({
  view: 'week',
  anchorDate: today,
  selectedDate: today,
  entries: [],
  loading: false,
  mutating: false,
  error: '',
})

let loadSequence = 0

export function setPlanView(view: PlanView): void {
  mealPlanState.view = view
}

export function setSelectedDate(isoDate: string): void {
  mealPlanState.selectedDate = isoDate
  mealPlanState.anchorDate = isoDate
}

export function goPrevPeriod(): void {
  const anchor = parseIsoDate(mealPlanState.anchorDate) ?? new Date()
  if (mealPlanState.view === 'week' && isWeekPrevDisabled(anchor)) return
  const next = mealPlanState.view === 'week' ? shiftWeek(anchor, -1) : shiftMonth(anchor, -1)
  mealPlanState.anchorDate = formatIsoDate(next)
  mealPlanState.selectedDate = mealPlanState.anchorDate
}

export function goNextPeriod(): void {
  const anchor = parseIsoDate(mealPlanState.anchorDate) ?? new Date()
  const next = mealPlanState.view === 'week' ? shiftWeek(anchor, 1) : shiftMonth(anchor, 1)
  mealPlanState.anchorDate = formatIsoDate(next)
  mealPlanState.selectedDate = mealPlanState.anchorDate
}

export async function loadMealPlan(): Promise<void> {
  const anchor = parseIsoDate(mealPlanState.anchorDate) ?? new Date()
  const range = mealPlanState.view === 'week' ? weekRange(anchor) : monthRange(anchor)
  const sequence = ++loadSequence
  mealPlanState.loading = true
  mealPlanState.error = ''
  try {
    const entries = await listMealPlan(range.from, range.to)
    if (sequence !== loadSequence) return
    mealPlanState.entries.splice(0, mealPlanState.entries.length, ...entries)
  } catch (error) {
    if (sequence !== loadSequence) return
    mealPlanState.error = errorMessage(error)
    throw error
  } finally {
    if (sequence === loadSequence) mealPlanState.loading = false
  }
}

export async function addMealPlanEntry(draft: MealPlanEntryDraft): Promise<MealPlanEntry> {
  if (!canEditPlanSlot(draft.date, draft.slot ?? 'breakfast')) {
    const error = new Error('Нельзя добавить блюдо в прошедший слот')
    mealPlanState.error = error.message
    throw error
  }
  mealPlanState.mutating = true
  mealPlanState.error = ''
  try {
    const created = await createMealPlanEntry(draft)
    mealPlanState.selectedDate = draft.date
    mealPlanState.anchorDate = draft.date
    mealPlanState.view = 'week'
    if (!mealPlanState.entries.some((entry) => entry.id === created.id)) {
      mealPlanState.entries.push(created)
    }
    try {
      await loadMealPlan()
    } catch {
      // create succeeded; keep optimistic entry and mealPlanState.error from load
    }
    return created
  } catch (error) {
    mealPlanState.error = errorMessage(error)
    throw error
  } finally {
    mealPlanState.mutating = false
  }
}

export async function removeMealPlanEntry(id: string): Promise<void> {
  const existing = mealPlanState.entries.find((entry) => entry.id === id)
  if (existing && !canEditPlanSlot(existing.date, existing.slot)) {
    const error = new Error('Нельзя изменить прошедший слот')
    mealPlanState.error = error.message
    throw error
  }
  mealPlanState.mutating = true
  mealPlanState.error = ''
  try {
    await deleteMealPlanEntry(id)
    const index = mealPlanState.entries.findIndex((entry) => entry.id === id)
    if (index !== -1) mealPlanState.entries.splice(index, 1)
  } catch (error) {
    mealPlanState.error = errorMessage(error)
    throw error
  } finally {
    mealPlanState.mutating = false
  }
}

export async function moveMealPlanEntry(
  id: string,
  draft: MealPlanMoveDraft,
): Promise<MealPlanEntry> {
  const existing = mealPlanState.entries.find((entry) => entry.id === id)
  if (!existing) {
    const error = new Error('Запись плана не найдена')
    mealPlanState.error = error.message
    throw error
  }
  if (
    !canEditPlanSlot(existing.date, existing.slot) ||
    !canEditPlanSlot(draft.date, draft.slot ?? existing.slot)
  ) {
    const error = new Error('Нельзя изменить прошедший слот')
    mealPlanState.error = error.message
    throw error
  }
  mealPlanState.mutating = true
  mealPlanState.error = ''
  try {
    const previousDate = existing.date
    const previousSlot = existing.slot
    const moved = await patchMealPlanEntry(id, draft)
    applyLocalMove(mealPlanState.entries, moved, previousDate, previousSlot)
    mealPlanState.selectedDate = moved.date
    mealPlanState.anchorDate = moved.date
    return moved
  } catch (error) {
    mealPlanState.error = errorMessage(error)
    throw error
  } finally {
    mealPlanState.mutating = false
  }
}

export async function updateMealPlanEntryRole(
  id: string,
  role: MealPlanEntryRole,
): Promise<MealPlanEntry> {
  return updateMealPlanEntryFields(id, { role })
}

export async function updateMealPlanEntryServing(
  id: string,
  patch: MealPlanEntryPatch,
): Promise<MealPlanEntry> {
  return updateMealPlanEntryFields(id, patch)
}

async function updateMealPlanEntryFields(
  id: string,
  patch: MealPlanEntryPatch,
): Promise<MealPlanEntry> {
  const existing = mealPlanState.entries.find((entry) => entry.id === id)
  if (!existing) {
    const error = new Error('Запись плана не найдена')
    mealPlanState.error = error.message
    throw error
  }
  if (!canEditPlanSlot(existing.date, existing.slot)) {
    const error = new Error('Нельзя изменить прошедший слот')
    mealPlanState.error = error.message
    throw error
  }
  mealPlanState.mutating = true
  mealPlanState.error = ''
  try {
    const updated = await patchMealPlanEntryFields(id, patch)
    const index = mealPlanState.entries.findIndex((entry) => entry.id === id)
    if (index !== -1) mealPlanState.entries.splice(index, 1, updated)
    return updated
  } catch (error) {
    mealPlanState.error = errorMessage(error)
    throw error
  } finally {
    mealPlanState.mutating = false
  }
}

function applyLocalMove(
  entries: MealPlanEntry[],
  moved: MealPlanEntry,
  previousDate: string,
  previousSlot: MealSlot,
): void {
  const without = entries.filter((entry) => entry.id !== moved.id)
  if (previousDate !== moved.date || previousSlot !== moved.slot) {
    renumberSlot(without, previousDate, previousSlot)
  }
  const targetOthers = without
    .filter((entry) => entry.date === moved.date && entry.slot === moved.slot)
    .sort((left, right) => left.position - right.position)
  const rest = without.filter((entry) => entry.date !== moved.date || entry.slot !== moved.slot)
  const insertAt = Math.min(Math.max(0, moved.position), targetOthers.length)
  const nextMoved = { ...moved }
  targetOthers.splice(insertAt, 0, nextMoved)
  targetOthers.forEach((entry, index) => {
    entry.position = index
  })
  entries.splice(0, entries.length, ...rest, ...targetOthers)
}

function renumberSlot(entries: MealPlanEntry[], date: string, slot: MealSlot): void {
  const slotEntries = entries
    .filter((entry) => entry.date === date && entry.slot === slot)
    .sort((left, right) => left.position - right.position)
  slotEntries.forEach((entry, index) => {
    entry.position = index
  })
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim() !== '') return error.message
  return 'Не удалось загрузить план'
}
