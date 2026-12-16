import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  comparePeriodPoint,
  isEntryInShoppingPeriod,
  normalizePeriodDate,
} from './shopping-list-validation'

describe('normalizePeriodDate', () => {
  it('keeps a plain ISO date', () => {
    assert.equal(normalizePeriodDate('2026-03-15'), '2026-03-15')
  })

  it('strips a time suffix from a date string', () => {
    assert.equal(normalizePeriodDate('2026-03-15T12:00:00.000Z'), '2026-03-15')
  })

  it('formats a UTC Date as YYYY-MM-DD', () => {
    assert.equal(normalizePeriodDate(new Date(Date.UTC(2026, 2, 15))), '2026-03-15')
  })
})

describe('comparePeriodPoint', () => {
  it('orders by day first', () => {
    assert.ok(comparePeriodPoint('2026-03-14', 'late', '2026-03-15', 'breakfast') < 0)
    assert.ok(comparePeriodPoint('2026-03-16', 'breakfast', '2026-03-15', 'late') > 0)
  })

  it('orders by slot when the day matches', () => {
    assert.ok(comparePeriodPoint('2026-03-15', 'breakfast', '2026-03-15', 'lunch') < 0)
    assert.equal(comparePeriodPoint('2026-03-15', 'lunch', '2026-03-15', 'lunch'), 0)
    assert.ok(comparePeriodPoint('2026-03-15', 'dinner', '2026-03-15', 'snack') > 0)
  })
})

describe('isEntryInShoppingPeriod', () => {
  const sameDay = {
    from: '2026-03-15',
    to: '2026-03-15',
    fromSlot: 'lunch' as const,
    toSlot: 'dinner' as const,
  }

  it('includes boundary slots on the same day', () => {
    assert.equal(isEntryInShoppingPeriod('2026-03-15', 'lunch', sameDay), true)
    assert.equal(isEntryInShoppingPeriod('2026-03-15', 'afternoon', sameDay), true)
    assert.equal(isEntryInShoppingPeriod('2026-03-15', 'dinner', sameDay), true)
  })

  it('excludes slots before fromSlot and after toSlot', () => {
    assert.equal(isEntryInShoppingPeriod('2026-03-15', 'breakfast', sameDay), false)
    assert.equal(isEntryInShoppingPeriod('2026-03-15', 'snack', sameDay), false)
    assert.equal(isEntryInShoppingPeriod('2026-03-15', 'late', sameDay), false)
  })

  it('includes every slot on a day strictly inside the range', () => {
    const multiDay = {
      from: '2026-03-14',
      to: '2026-03-16',
      fromSlot: 'dinner' as const,
      toSlot: 'snack' as const,
    }
    assert.equal(isEntryInShoppingPeriod('2026-03-15', 'breakfast', multiDay), true)
    assert.equal(isEntryInShoppingPeriod('2026-03-15', 'late', multiDay), true)
    assert.equal(isEntryInShoppingPeriod('2026-03-14', 'afternoon', multiDay), false)
    assert.equal(isEntryInShoppingPeriod('2026-03-14', 'dinner', multiDay), true)
    assert.equal(isEntryInShoppingPeriod('2026-03-16', 'snack', multiDay), true)
    assert.equal(isEntryInShoppingPeriod('2026-03-16', 'lunch', multiDay), false)
  })
})
