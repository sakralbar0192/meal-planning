import { reactive } from 'vue'
import type { MealPlanEntry, MealPlanEntryDraft, PlanView } from './meal-plan.ts'
import {
  canEditPlanDate,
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
  const next =
    mealPlanState.view === 'week' ? shiftWeek(anchor, -1) : shiftMonth(anchor, -1)
  mealPlanState.anchorDate = formatIsoDate(next)
  mealPlanState.selectedDate = mealPlanState.anchorDate
}

export function goNextPeriod(): void {
  const anchor = parseIsoDate(mealPlanState.anchorDate) ?? new Date()
  const next =
    mealPlanState.view === 'week' ? shiftWeek(anchor, 1) : shiftMonth(anchor, 1)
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
  if (!canEditPlanDate(draft.date)) {
    const error = new Error('Нельзя добавить блюдо на прошедшую дату')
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
  if (existing && !canEditPlanDate(existing.date)) {
    const error = new Error('Нельзя изменить прошедший день')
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

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim() !== '') return error.message
  return 'Не удалось загрузить план'
}
