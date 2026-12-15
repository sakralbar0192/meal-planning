export type ShoppingListItemKind = 'aggregated'

export type ShoppingListItem = {
  id: string
  kind: ShoppingListItemKind
  name: string
  amount: string
  checked: boolean
}

export type ShoppingList = {
  from: string
  to: string
  items: readonly ShoppingListItem[]
}

export type ShoppingPeriodEndpoint = 'from' | 'to'

export type ShoppingListView = 'list' | 'pick-from' | 'pick-to'

export function formatPeriodLabel(from: string, to: string): string {
  const fromDate = parseLooseDate(from)
  const toDate = parseLooseDate(to)
  if (!fromDate || !toDate) return `${from} – ${to}`
  const fromText = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(
    fromDate,
  )
  const toText = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(toDate)
  return `${fromText} – ${toText}`
}

export function formatEndpointLabel(isoDate: string): string {
  const date = parseLooseDate(isoDate)
  if (!date) return isoDate
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function isEmptyShoppingList(items: readonly ShoppingListItem[]): boolean {
  return items.length === 0
}

export function clampPeriod(from: string, to: string): { from: string; to: string } {
  if (from <= to) return { from, to }
  return { from, to: from }
}

export function isStartDateDisabled(isoDate: string, todayIso: string): boolean {
  return isoDate < todayIso
}

export function isEndDateDisabled(isoDate: string, fromIso: string): boolean {
  return isoDate < fromIso
}

function parseLooseDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null
  }
  return date
}
