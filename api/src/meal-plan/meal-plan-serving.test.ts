import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ApiError } from '../common/api-error'
import { nextMainServing } from './meal-plan-serving'

describe('nextMainServing', () => {
  it('keeps the current portions mode when the patch has no serving fields', () => {
    assert.deepEqual(nextMainServing({ servingMode: 'portions', portions: 4 }, {}, 2), {
      servingMode: 'portions',
      portions: 4,
    })
  })

  it('starts a new main in portions from the fallback', () => {
    assert.deepEqual(nextMainServing(null, {}, 1), { servingMode: 'portions', portions: 1 })
  })

  it('switches to eaters only with a member list', () => {
    assert.deepEqual(
      nextMainServing(
        { servingMode: 'portions', portions: 4 },
        { servingMode: 'eaters', eaterMemberIds: ['member-1'] },
        4,
      ),
      { servingMode: 'eaters', eaterMemberIds: ['member-1'] },
    )
    assert.throws(
      () => nextMainServing({ servingMode: 'portions', portions: 4 }, { servingMode: 'eaters' }, 4),
      (error: unknown) => error instanceof ApiError && error.message === 'Укажите eaterMemberIds',
    )
  })

  it('rejects mixed mode fields', () => {
    assert.throws(
      () =>
        nextMainServing(
          { servingMode: 'portions', portions: 2 },
          { servingMode: 'eaters', eaterMemberIds: ['member-1'], portions: 2 },
          2,
        ),
      (error: unknown) =>
        error instanceof ApiError && error.message === 'Для режима eaters не указывайте portions',
    )
  })
})
