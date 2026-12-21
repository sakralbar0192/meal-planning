import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { deadlineTodayIso, isSlotPast } from './slot-deadline.ts'

describe('isSlotPast', () => {
  it('keeps a slot open until its deadline hour and closes it at the deadline', () => {
    assert.equal(
      isSlotPast('2026-03-15', 'breakfast', new Date('2026-03-15T09:59:59+03:00')),
      false,
    )
    assert.equal(isSlotPast('2026-03-15', 'breakfast', new Date('2026-03-15T10:00:00+03:00')), true)
    assert.equal(isSlotPast('2026-03-15', 'lunch', new Date('2026-03-15T15:59:59+03:00')), false)
    assert.equal(isSlotPast('2026-03-15', 'lunch', new Date('2026-03-15T16:00:00+03:00')), true)
  })

  it('closes late at the start of the next Moscow day', () => {
    assert.equal(isSlotPast('2026-03-15', 'late', new Date('2026-03-15T23:59:59+03:00')), false)
    assert.equal(isSlotPast('2026-03-15', 'late', new Date('2026-03-16T00:00:00+03:00')), true)
  })

  it('uses the Moscow calendar day for today', () => {
    assert.equal(deadlineTodayIso(new Date('2026-03-15T23:30:00+03:00')), '2026-03-15')
    assert.equal(deadlineTodayIso(new Date('2026-03-16T00:30:00+07:00')), '2026-03-15')
  })
})
