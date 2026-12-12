import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { deleteConfirmText } from './recipe.ts'

describe('deleteConfirmText', () => {
  it('quotes the recipe title', () => {
    assert.equal(
      deleteConfirmText('Паста с томатами и базиликом'),
      '«Паста с томатами и базиликом» будет удалена без возможности восстановления.',
    )
  })
})
