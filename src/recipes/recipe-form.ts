export const DEFAULT_SERVINGS = 4

export const MIN_SERVINGS = 1

export function titleError(title: string): string | undefined {
  if (title.trim() === '') return 'Введите название'
  return undefined
}

export function stepServings(value: number, delta: number): number {
  return Math.max(MIN_SERVINGS, value + delta)
}
