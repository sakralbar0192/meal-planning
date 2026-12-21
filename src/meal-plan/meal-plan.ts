import { deadlineTodayIso, isSlotPast } from './slot-deadline.ts'

export const MEAL_SLOTS = ['breakfast', 'snack', 'lunch', 'afternoon', 'dinner', 'late'] as const

export type MealSlot = (typeof MEAL_SLOTS)[number]

export const MEAL_SLOT_LABELS: Record<MealSlot, string> = {
  breakfast: 'Завтрак',
  snack: 'Перекус',
  lunch: 'Обед',
  afternoon: 'Полдник',
  dinner: 'Ужин',
  late: 'Поздний ужин',
}

export const PRODUCT_UNITS = ['г', 'мл', 'шт'] as const

export type ProductUnit = (typeof PRODUCT_UNITS)[number]

export type MealPlanEntryKind = 'recipe' | 'product'

export type MealPlanEntryRole = 'main' | 'side'

export const SERVING_MODES = ['portions', 'eaters'] as const

export type ServingMode = (typeof SERVING_MODES)[number]

export type MealPlanPortionsServing = {
  servingMode: 'portions'
  portions: number
}

export type MealPlanEatersServing = {
  servingMode: 'eaters'
  eaterMemberIds: string[]
}

export type MealPlanMainServing = MealPlanPortionsServing | MealPlanEatersServing

export type MealPlanRecipeSnapshot = {
  id: string
  title: string
  minutes: number
}

export type MealPlanProductSnapshot = {
  id: string
  name: string
  defaultUnit: ProductUnit
}

type MealPlanEntryBase = {
  id: string
  date: string
  slot: MealSlot
  position: number
  role: MealPlanEntryRole
}

export type MealPlanRecipeEntry = MealPlanEntryBase &
  MealPlanMainServing & {
    kind: 'recipe'
    role: 'main'
    recipe: MealPlanRecipeSnapshot
  }

export type MealPlanProductSideEntry = MealPlanEntryBase & {
  kind: 'product'
  role: 'side'
  product: MealPlanProductSnapshot
  quantity: number
  unit?: ProductUnit
}

export type MealPlanProductMainEntry = MealPlanEntryBase &
  MealPlanMainServing & {
    kind: 'product'
    role: 'main'
    product: MealPlanProductSnapshot
    quantity: number
    unit?: ProductUnit
  }

export type MealPlanProductEntry = MealPlanProductSideEntry | MealPlanProductMainEntry

export type MealPlanEntry = MealPlanRecipeEntry | MealPlanProductEntry

export type MealPlanRecipeEntryDraft = {
  date: string
  slot: MealSlot
  recipeId: string
  kind?: 'recipe'
}

export type MealPlanProductEntryDraft = {
  date: string
  slot: MealSlot
  kind: 'product'
  productId: string
  quantity: number
  unit?: ProductUnit
  role?: MealPlanEntryRole
}

export type MealPlanEntryDraft = MealPlanRecipeEntryDraft | MealPlanProductEntryDraft

export type MealPlanMoveDraft = {
  date: string
  slot: MealSlot
  position?: number
}

export type MealPlanEntryPatch = {
  role?: MealPlanEntryRole
  servingMode?: ServingMode
  portions?: number
  eaterMemberIds?: string[]
}

export type PlanView = 'week' | 'month'

export const WEEKDAY_LABELS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] as const

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export function isMealSlot(value: string): value is MealSlot {
  return (MEAL_SLOTS as readonly string[]).includes(value)
}

export function isProductUnit(value: string): value is ProductUnit {
  return (PRODUCT_UNITS as readonly string[]).includes(value)
}

export function isRecipeEntry(entry: MealPlanEntry): entry is MealPlanRecipeEntry {
  return entry.kind === 'recipe'
}

export function isProductEntry(entry: MealPlanEntry): entry is MealPlanProductEntry {
  return entry.kind === 'product'
}

export function isMainEntry(
  entry: MealPlanEntry,
): entry is MealPlanRecipeEntry | MealPlanProductMainEntry {
  return entry.role === 'main'
}

export function isServingMode(value: string): value is ServingMode {
  return (SERVING_MODES as readonly string[]).includes(value)
}

export function entryTitle(entry: MealPlanEntry): string {
  return isRecipeEntry(entry) ? entry.recipe.title : entry.product.name
}

export function defaultProductQuantity(unit: ProductUnit): number {
  return unit === 'шт' ? 1 : 100
}

export function productQuantityMeta(quantity: number, unit: ProductUnit): string {
  return `${String(quantity)} ${unit}`
}

export function productPickMeta(
  quantity: number,
  unit: ProductUnit,
  role?: MealPlanEntryRole,
): string {
  const qty = productQuantityMeta(quantity, unit)
  if (role === undefined) return qty
  return `${qty} · ${role === 'main' ? 'основное' : 'дополнение'}`
}

export function partitionSlotEntries(entries: MealPlanEntry[]): {
  mains: MealPlanEntry[]
  sides: MealPlanEntry[]
} {
  const mains: MealPlanEntry[] = []
  const sides: MealPlanEntry[] = []
  for (const entry of entries) {
    if (entry.role === 'side') sides.push(entry)
    else mains.push(entry)
  }
  return { mains, sides }
}

export function slotShowsRoleBlocks(mains: MealPlanEntry[], sides: MealPlanEntry[]): boolean {
  return mains.length > 0 && sides.length > 0
}

export function entryLineLabel(entry: MealPlanEntry, options?: { showMainHint?: boolean }): string {
  if (isRecipeEntry(entry)) return entry.recipe.title
  const unit = entry.unit ?? entry.product.defaultUnit
  const base = `${entry.product.name} · ${productQuantityMeta(entry.quantity, unit)}`
  if (options?.showMainHint && entry.role === 'main') return `${base} (основное)`
  return base
}

export function canToggleEntryRole(entry: MealPlanEntry): boolean {
  return isProductEntry(entry)
}

export function roleToggleLabel(role: MealPlanEntryRole): string {
  return role === 'main' ? 'Сделать дополнением' : 'Сделать основным'
}

export function oppositeRole(role: MealPlanEntryRole): MealPlanEntryRole {
  return role === 'main' ? 'side' : 'main'
}

export function parseIsoDate(value: string): Date | null {
  if (!DATE_RE.test(value)) return null
  const [yearText, monthText, dayText] = value.split('-')
  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null
  }
  return date
}

export function formatIsoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function startOfWeek(date: Date): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const day = result.getDay()
  const offset = day === 0 ? -6 : 1 - day
  result.setDate(result.getDate() + offset)
  return result
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  result.setDate(result.getDate() + days)
  return result
}

export function weekDates(anchor: Date): string[] {
  const start = startOfWeek(anchor)
  return Array.from({ length: 7 }, (_, index) => formatIsoDate(addDays(start, index)))
}

export function weekRange(anchor: Date): { from: string; to: string } {
  const days = weekDates(anchor)
  return { from: days[0]!, to: days[6]! }
}

export function monthRange(anchor: Date): { from: string; to: string } {
  const year = anchor.getFullYear()
  const month = anchor.getMonth()
  const from = formatIsoDate(new Date(year, month, 1))
  const to = formatIsoDate(new Date(year, month + 1, 0))
  return { from, to }
}

export type MonthCell = {
  date: string
  day: number
  inMonth: boolean
  isToday: boolean
}

export function monthGrid(anchor: Date, today = new Date()): MonthCell[] {
  const year = anchor.getFullYear()
  const month = anchor.getMonth()
  const first = new Date(year, month, 1)
  const start = startOfWeek(first)
  const todayIso = deadlineTodayIso(today)
  return Array.from({ length: 42 }, (_, index) => {
    const date = addDays(start, index)
    const iso = formatIsoDate(date)
    return {
      date: iso,
      day: date.getDate(),
      inMonth: date.getMonth() === month,
      isToday: iso === todayIso,
    }
  })
}

export function shiftWeek(anchor: Date, weeks: number): Date {
  return addDays(startOfWeek(anchor), weeks * 7)
}

export function shiftMonth(anchor: Date, months: number): Date {
  return new Date(anchor.getFullYear(), anchor.getMonth() + months, 1)
}

export function monthTitle(anchor: Date): string {
  return new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' }).format(anchor)
}

export function weekTitle(anchor: Date): string {
  const days = weekDates(anchor)
  const from = parseIsoDate(days[0]!)!
  const to = parseIsoDate(days[6]!)!
  const fromText = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(from)
  const toText = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(to)
  return `${fromText} – ${toText}`
}

export function weekdayIndex(isoDate: string): number {
  const date = parseIsoDate(isoDate)
  if (!date) return 0
  const day = date.getDay()
  return day === 0 ? 6 : day - 1
}

export function entriesForDate(entries: MealPlanEntry[], date: string): MealPlanEntry[] {
  return entries.filter((entry) => entry.date === date)
}

export function entriesForSlot(
  entries: MealPlanEntry[],
  date: string,
  slot: MealSlot,
): MealPlanEntry[] {
  return entries
    .filter((entry) => entry.date === date && entry.slot === slot)
    .slice()
    .sort((a, b) => a.position - b.position)
}

export function planIsEmpty(entries: MealPlanEntry[]): boolean {
  return entries.length === 0
}

export function datesWithEntries(entries: MealPlanEntry[]): Set<string> {
  return new Set(entries.map((entry) => entry.date))
}

export function isPastDate(isoDate: string, today = new Date()): boolean {
  return isoDate < deadlineTodayIso(today)
}

export function canEditPlanDate(isoDate: string, today = new Date()): boolean {
  return Boolean(parseIsoDate(isoDate)) && !isPastDate(isoDate, today)
}

export function canEditPlanSlot(isoDate: string, slot: MealSlot, now = new Date()): boolean {
  return Boolean(parseIsoDate(isoDate)) && !isSlotPast(isoDate, slot, now)
}

export function firstOpenSlot(isoDate: string, now = new Date()): MealSlot | null {
  return MEAL_SLOTS.find((slot) => canEditPlanSlot(isoDate, slot, now)) ?? null
}

export function isWeekPrevDisabled(anchor: Date, today = new Date()): boolean {
  return startOfWeek(anchor).getTime() <= startOfWeek(today).getTime()
}

export function entryForRecipeInSlot(
  entries: MealPlanEntry[],
  date: string,
  slot: MealSlot,
  recipeId: string,
): MealPlanRecipeEntry | undefined {
  return entries.find(
    (entry): entry is MealPlanRecipeEntry =>
      entry.date === date &&
      entry.slot === slot &&
      entry.kind === 'recipe' &&
      entry.recipe.id === recipeId,
  )
}

export function entryForProductInSlot(
  entries: MealPlanEntry[],
  date: string,
  slot: MealSlot,
  productId: string,
): MealPlanProductEntry | undefined {
  return entries.find(
    (entry): entry is MealPlanProductEntry =>
      entry.date === date &&
      entry.slot === slot &&
      entry.kind === 'product' &&
      entry.product.id === productId,
  )
}

export function isNoOpMealPlanMove(
  entries: MealPlanEntry[],
  entryId: string,
  date: string,
  slot: MealSlot,
  position?: number,
): boolean {
  const current = entries.find((entry) => entry.id === entryId)
  if (!current || current.date !== date || current.slot !== slot) return false
  const ordered = entriesForSlot(entries, date, slot)
  const currentIndex = ordered.findIndex((entry) => entry.id === entryId)
  if (currentIndex === -1) return false
  const maxInsert = Math.max(0, ordered.length - 1)
  const insertAt = position === undefined ? maxInsert : Math.min(Math.max(0, position), maxInsert)
  return currentIndex === insertAt
}
