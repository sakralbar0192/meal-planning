import { type MealSlot } from './meal-plan'

export const DEFAULT_SLOT_DEADLINE_TZ = 'Europe/Moscow'

const SLOT_DEADLINE_HOUR: Record<Exclude<MealSlot, 'late'>, number> = {
  breakfast: 10,
  snack: 13,
  lunch: 16,
  afternoon: 18,
  dinner: 21,
}

export function slotDeadlineTimeZone(raw = process.env.MEAL_PLAN_TZ): string {
  const value = raw?.trim() || DEFAULT_SLOT_DEADLINE_TZ
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value }).format(new Date())
    return value
  } catch {
    return DEFAULT_SLOT_DEADLINE_TZ
  }
}

export function isSlotPast(
  date: string,
  slot: MealSlot,
  now = new Date(),
  timeZone = slotDeadlineTimeZone(),
): boolean {
  const local = zonedDateTime(now, timeZone)
  const deadlineDate = slot === 'late' ? addCalendarDays(date, 1) : date
  if (local.date !== deadlineDate) return local.date > deadlineDate
  if (slot === 'late') return true
  const deadlineSeconds = SLOT_DEADLINE_HOUR[slot] * 3600
  const localSeconds = local.hour * 3600 + local.minute * 60 + local.second
  return localSeconds >= deadlineSeconds
}

function zonedDateTime(
  now: Date,
  timeZone: string,
): { date: string; hour: number; minute: number; second: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now)
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? ''
  return {
    date: `${value('year')}-${value('month')}-${value('day')}`,
    hour: Number(value('hour')),
    minute: Number(value('minute')),
    second: Number(value('second')),
  }
}

function addCalendarDays(iso: string, days: number): string {
  const [yearText, monthText, dayText] = iso.split('-')
  const date = new Date(Date.UTC(Number(yearText), Number(monthText) - 1, Number(dayText) + days))
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
