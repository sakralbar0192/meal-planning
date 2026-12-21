import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isSlotPast, slotDeadlineTimeZone } from './slot-deadline'

const tz = 'Europe/Moscow'

describe('isSlotPast', () => {
  it('keeps a slot open until its deadline hour and closes it at the deadline', () => {
    assert.equal(
      isSlotPast('2026-03-15', 'breakfast', new Date('2026-03-15T09:59:59+03:00'), tz),
      false,
    )
    assert.equal(
      isSlotPast('2026-03-15', 'breakfast', new Date('2026-03-15T10:00:00+03:00'), tz),
      true,
    )
    assert.equal(
      isSlotPast('2026-03-15', 'snack', new Date('2026-03-15T12:59:59+03:00'), tz),
      false,
    )
    assert.equal(isSlotPast('2026-03-15', 'snack', new Date('2026-03-15T13:00:00+03:00'), tz), true)
    assert.equal(
      isSlotPast('2026-03-15', 'lunch', new Date('2026-03-15T15:59:59+03:00'), tz),
      false,
    )
    assert.equal(isSlotPast('2026-03-15', 'lunch', new Date('2026-03-15T16:00:00+03:00'), tz), true)
    assert.equal(
      isSlotPast('2026-03-15', 'afternoon', new Date('2026-03-15T17:59:59+03:00'), tz),
      false,
    )
    assert.equal(
      isSlotPast('2026-03-15', 'afternoon', new Date('2026-03-15T18:00:00+03:00'), tz),
      true,
    )
    assert.equal(
      isSlotPast('2026-03-15', 'dinner', new Date('2026-03-15T20:59:59+03:00'), tz),
      false,
    )
    assert.equal(
      isSlotPast('2026-03-15', 'dinner', new Date('2026-03-15T21:00:00+03:00'), tz),
      true,
    )
  })

  it('closes late at the start of the next calendar day', () => {
    assert.equal(isSlotPast('2026-03-15', 'late', new Date('2026-03-15T23:59:59+03:00'), tz), false)
    assert.equal(isSlotPast('2026-03-15', 'late', new Date('2026-03-16T00:00:00+03:00'), tz), true)
  })

  it('treats earlier days as past and later days as open', () => {
    const evening = new Date('2026-03-15T19:00:00+03:00')
    assert.equal(isSlotPast('2026-03-14', 'late', evening, tz), true)
    assert.equal(isSlotPast('2026-03-15', 'lunch', evening, tz), true)
    assert.equal(isSlotPast('2026-03-15', 'dinner', evening, tz), false)
    assert.equal(isSlotPast('2026-03-16', 'breakfast', evening, tz), false)
  })
})

describe('slotDeadlineTimeZone', () => {
  it('falls back to Europe/Moscow when the zone is missing or invalid', () => {
    assert.equal(slotDeadlineTimeZone(''), 'Europe/Moscow')
    assert.equal(slotDeadlineTimeZone('Not/AZone'), 'Europe/Moscow')
    assert.equal(slotDeadlineTimeZone('Asia/Novosibirsk'), 'Asia/Novosibirsk')
  })
})
