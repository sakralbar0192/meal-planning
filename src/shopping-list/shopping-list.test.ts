import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  groupShoppingItemsByCategory,
  isStartSlotDisabled,
  type ShoppingListItem,
} from './shopping-list.ts'

function item(
  partial: Pick<ShoppingListItem, 'id' | 'name' | 'category'> & Partial<ShoppingListItem>,
): ShoppingListItem {
  return {
    kind: 'aggregated',
    amount: '1 шт',
    checked: false,
    ...partial,
  }
}

describe('groupShoppingItemsByCategory', () => {
  it('orders sections by the category catalog and skips empty ones', () => {
    const sections = groupShoppingItemsByCategory([
      item({ id: '1', name: 'Курица', category: 'Мясо' }),
      item({ id: '2', name: 'Молоко', category: 'Молочное' }),
      item({ id: '3', name: 'Укроп', category: 'Овощи' }),
    ])
    assert.deepEqual(
      sections.map((section) => section.category),
      ['Овощи', 'Молочное', 'Мясо'],
    )
  })

  it('maps unknown categories to Прочее', () => {
    const sections = groupShoppingItemsByCategory([
      item({ id: '1', name: 'Странное', category: 'Нет такой' }),
      item({ id: '2', name: 'Соль', category: 'Прочее' }),
    ])
    assert.equal(sections.length, 1)
    assert.equal(sections[0]!.category, 'Прочее')
    assert.equal(sections[0]!.items.length, 2)
  })
})

describe('shopping period slots', () => {
  it('disables a start slot after its Moscow deadline', () => {
    const afternoon = new Date('2026-03-15T14:00:00+03:00')
    assert.equal(isStartSlotDisabled('2026-03-15', 'breakfast', afternoon), true)
    assert.equal(isStartSlotDisabled('2026-03-15', 'lunch', afternoon), false)
  })
})
