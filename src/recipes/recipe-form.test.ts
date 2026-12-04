import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { DEFAULT_SERVINGS, stepServings, titleError } from './recipe-form.ts'

describe('titleError', () => {
  it('asks for a title only when it is empty', () => {
    assert.equal(titleError(''), 'Введите название')
    assert.equal(titleError('   '), 'Введите название')
    assert.equal(titleError('Паста'), undefined)
  })
})

describe('stepServings', () => {
  it('steps from four and does not go below one', () => {
    assert.equal(stepServings(DEFAULT_SERVINGS, 1), 5)
    assert.equal(stepServings(DEFAULT_SERVINGS, -1), 3)
    assert.equal(stepServings(1, -1), 1)
  })
})
