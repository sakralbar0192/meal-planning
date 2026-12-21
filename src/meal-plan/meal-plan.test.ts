import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  canEditPlanDate,
  canEditPlanSlot,
  canToggleEntryRole,
  defaultProductQuantity,
  entryForProductInSlot,
  entryForRecipeInSlot,
  entryLineLabel,
  entryTitle,
  isNoOpMealPlanMove,
  isPastDate,
  isWeekPrevDisabled,
  monthGrid,
  monthRange,
  oppositeRole,
  parseIsoDate,
  partitionSlotEntries,
  productPickMeta,
  roleToggleLabel,
  slotShowsRoleBlocks,
  startOfWeek,
  weekDates,
  weekRange,
  type MealPlanEntry,
} from './meal-plan.ts'

describe('parseIsoDate', () => {
  it('parses a valid calendar date', () => {
    const date = parseIsoDate('2026-03-15')
    assert.ok(date)
    assert.equal(date.getFullYear(), 2026)
    assert.equal(date.getMonth(), 2)
    assert.equal(date.getDate(), 15)
  })

  it('rejects invalid format and impossible dates', () => {
    assert.equal(parseIsoDate('2026/03/15'), null)
    assert.equal(parseIsoDate('2026-02-30'), null)
    assert.equal(parseIsoDate(''), null)
  })
})

describe('startOfWeek and weekDates', () => {
  it('starts the week on Monday and ends on Sunday', () => {
    const wednesday = new Date(2026, 2, 11)
    const start = startOfWeek(wednesday)
    assert.equal(start.getDay(), 1)
    assert.equal(start.getFullYear(), 2026)
    assert.equal(start.getMonth(), 2)
    assert.equal(start.getDate(), 9)

    const days = weekDates(wednesday)
    assert.deepEqual(days, [
      '2026-03-09',
      '2026-03-10',
      '2026-03-11',
      '2026-03-12',
      '2026-03-13',
      '2026-03-14',
      '2026-03-15',
    ])
  })
})

describe('weekRange and monthRange', () => {
  it('returns inclusive week bounds', () => {
    assert.deepEqual(weekRange(new Date(2026, 2, 11)), {
      from: '2026-03-09',
      to: '2026-03-15',
    })
  })

  it('returns first and last day of the month', () => {
    assert.deepEqual(monthRange(new Date(2026, 1, 15)), {
      from: '2026-02-01',
      to: '2026-02-28',
    })
  })
})

describe('monthGrid', () => {
  it('builds 42 cells and marks in-month days', () => {
    const today = new Date('2026-03-10T12:00:00+03:00')
    const cells = monthGrid(new Date(2026, 2, 1), today)
    assert.equal(cells.length, 42)
    assert.equal(cells.filter((cell) => cell.inMonth).length, 31)
    assert.equal(cells[0]?.date, '2026-02-23')
    assert.equal(cells[0]?.inMonth, false)
    const todayCell = cells.find((cell) => cell.date === '2026-03-10')
    assert.ok(todayCell)
    assert.equal(todayCell.isToday, true)
    assert.equal(todayCell.inMonth, true)
  })
})

describe('past date helpers', () => {
  const today = new Date('2026-03-11T12:00:00+03:00')

  it('marks dates before today as past and not editable', () => {
    assert.equal(isPastDate('2026-03-10', today), true)
    assert.equal(isPastDate('2026-03-11', today), false)
    assert.equal(canEditPlanDate('2026-03-10', today), false)
    assert.equal(canEditPlanDate('2026-03-11', today), true)
  })

  it('locks only slots whose deadline has passed', () => {
    const afternoon = new Date('2026-03-11T14:00:00+03:00')
    assert.equal(canEditPlanSlot('2026-03-11', 'breakfast', afternoon), false)
    assert.equal(canEditPlanSlot('2026-03-11', 'lunch', afternoon), true)
    assert.equal(canEditPlanDate('2026-03-11', afternoon), true)
  })

  it('disables week prev on the current week and keeps it for future weeks', () => {
    assert.equal(isWeekPrevDisabled(new Date(2026, 2, 11), today), true)
    assert.equal(isWeekPrevDisabled(new Date(2026, 2, 16), today), false)
  })

  it('finds an entry for a recipe in a slot', () => {
    const entries: MealPlanEntry[] = [
      {
        id: 'e1',
        date: '2026-03-11',
        slot: 'lunch',
        position: 0,
        kind: 'recipe',
        role: 'main',
        servingMode: 'portions',
        portions: 4,
        recipe: { id: 'r1', title: 'Суп', minutes: 30 },
      },
    ]
    assert.equal(entryForRecipeInSlot(entries, '2026-03-11', 'lunch', 'r1')?.id, 'e1')
    assert.equal(entryForRecipeInSlot(entries, '2026-03-11', 'lunch', 'r2'), undefined)
  })

  it('finds a product entry and builds titles/meta', () => {
    const entries: MealPlanEntry[] = [
      {
        id: 'e2',
        date: '2026-03-11',
        slot: 'lunch',
        position: 1,
        kind: 'product',
        role: 'side',
        product: { id: 'p1', name: 'Хлеб', defaultUnit: 'г' },
        quantity: 200,
        unit: 'г',
      },
    ]
    assert.equal(entryForProductInSlot(entries, '2026-03-11', 'lunch', 'p1')?.id, 'e2')
    assert.equal(entryTitle(entries[0]!), 'Хлеб')
    assert.equal(defaultProductQuantity('шт'), 1)
    assert.equal(defaultProductQuantity('г'), 100)
    assert.equal(defaultProductQuantity('мл'), 100)
    assert.equal(productPickMeta(100, 'г'), '100 г')
    assert.equal(productPickMeta(200, 'г', 'side'), '200 г · дополнение')
  })
})

describe('slot role partition and labels', () => {
  const recipeMain: MealPlanEntry = {
    id: 'r1',
    date: '2026-03-11',
    slot: 'lunch',
    position: 0,
    kind: 'recipe',
    role: 'main',
    servingMode: 'portions',
    portions: 4,
    recipe: { id: 'soup', title: 'Борщ', minutes: 40 },
  }
  const productSide: MealPlanEntry = {
    id: 'p1',
    date: '2026-03-11',
    slot: 'lunch',
    position: 1,
    kind: 'product',
    role: 'side',
    product: { id: 'bread', name: 'Хлеб', defaultUnit: 'г' },
    quantity: 200,
    unit: 'г',
  }
  const productMain: MealPlanEntry = {
    id: 'p2',
    date: '2026-03-11',
    slot: 'breakfast',
    position: 0,
    kind: 'product',
    role: 'main',
    servingMode: 'portions',
    portions: 1,
    product: { id: 'apple', name: 'Яблоко', defaultUnit: 'шт' },
    quantity: 1,
    unit: 'шт',
  }

  it('partitions mains and sides by role', () => {
    assert.deepEqual(partitionSlotEntries([recipeMain, productSide]), {
      mains: [recipeMain],
      sides: [productSide],
    })
    assert.deepEqual(partitionSlotEntries([productMain]), {
      mains: [productMain],
      sides: [],
    })
  })

  it('shows role blocks only when both mains and sides exist', () => {
    assert.equal(slotShowsRoleBlocks([recipeMain], [productSide]), true)
    assert.equal(slotShowsRoleBlocks([recipeMain], []), false)
    assert.equal(slotShowsRoleBlocks([], [productSide]), false)
  })

  it('builds entry line labels with qty and optional main hint', () => {
    assert.equal(entryLineLabel(recipeMain), 'Борщ')
    assert.equal(entryLineLabel(productSide), 'Хлеб · 200 г')
    assert.equal(entryLineLabel(productMain), 'Яблоко · 1 шт')
    assert.equal(entryLineLabel(productMain, { showMainHint: true }), 'Яблоко · 1 шт (основное)')
  })

  it('allows role toggle only for products and maps CTA copy', () => {
    assert.equal(canToggleEntryRole(recipeMain), false)
    assert.equal(canToggleEntryRole(productSide), true)
    assert.equal(roleToggleLabel('side'), 'Сделать основным')
    assert.equal(roleToggleLabel('main'), 'Сделать дополнением')
    assert.equal(oppositeRole('main'), 'side')
    assert.equal(oppositeRole('side'), 'main')
  })
})

describe('isNoOpMealPlanMove', () => {
  const date = '2026-03-11'
  const slot = 'lunch' as const

  function entry(id: string, position: number, recipeId = id): MealPlanEntry {
    return {
      id,
      date,
      slot,
      position,
      kind: 'recipe',
      role: 'main',
      servingMode: 'portions',
      portions: 4,
      recipe: { id: recipeId, title: id, minutes: 10 },
    }
  }

  it('treats append as a move when sparse position matches length - 1 but entry is not last', () => {
    const entries = [entry('a', 0), entry('b', 1), entry('c', 2)]
    // After deleting a middle sibling elsewhere, leftover can look like [b:1, c:2]
    const sparse = [entry('b', 1), entry('c', 2)]
    assert.equal(isNoOpMealPlanMove(sparse, 'b', date, slot), false)
    assert.equal(isNoOpMealPlanMove(entries, 'c', date, slot), true)
  })

  it('treats append as no-op only when the entry is already last by order', () => {
    const entries = [entry('a', 0), entry('b', 5)]
    assert.equal(isNoOpMealPlanMove(entries, 'b', date, slot), true)
    assert.equal(isNoOpMealPlanMove(entries, 'a', date, slot), false)
  })

  it('detects reorder no-op and real reorder by target index', () => {
    const entries = [entry('a', 0), entry('b', 2), entry('c', 5)]
    assert.equal(isNoOpMealPlanMove(entries, 'b', date, slot, 1), true)
    assert.equal(isNoOpMealPlanMove(entries, 'b', date, slot, 0), false)
    assert.equal(isNoOpMealPlanMove(entries, 'c', date, slot, 0), false)
  })

  it('is not a no-op when date or slot changes', () => {
    const entries = [entry('a', 0)]
    assert.equal(isNoOpMealPlanMove(entries, 'a', date, 'dinner'), false)
    assert.equal(isNoOpMealPlanMove(entries, 'a', '2026-03-12', slot), false)
  })
})
