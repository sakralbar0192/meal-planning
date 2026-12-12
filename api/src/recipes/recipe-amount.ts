const BY_TASTE_AMOUNT = 'по вкусу'

export function isByTasteAmount(amount: string): boolean {
  return amount.trim().toLowerCase() === BY_TASTE_AMOUNT
}

export function extractUnit(amount: string): string {
  const trimmed = amount.trim()
  if (trimmed === '' || isByTasteAmount(trimmed)) return ''
  const match = trimmed.match(/^(\d+(?:[.,]\d+)?(?:\s*[-–—]\s*\d+(?:[.,]\d+)?)?)(?:\s+(.*))?$/u)
  if (!match) return trimmed
  return (match[2] ?? '').trim()
}
