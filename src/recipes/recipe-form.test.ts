import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  DEFAULT_SERVINGS,
  minutesError,
  parseMinutes,
  stepServings,
  titleError,
} from './recipe-form.ts'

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

describe('minutesError', () => {
  it('accepts empty and whole minutes, rejects junk', () => {
    assert.equal(minutesError(''), undefined)
    assert.equal(minutesError('  '), undefined)
    assert.equal(minutesError('35'), undefined)
    assert.equal(minutesError(' 12 '), undefined)
    assert.equal(minutesError('abc'), 'Введите целое число минут')
    assert.equal(minutesError('-5'), 'Введите целое число минут')
    assert.equal(minutesError('1.5'), 'Введите целое число минут')
    assert.equal(minutesError('35м'), 'Введите целое число минут')
  })
})

describe('parseMinutes', () => {
  it('reads empty as zero and keeps whole minutes', () => {
    assert.equal(parseMinutes(''), 0)
    assert.equal(parseMinutes('  '), 0)
    assert.equal(parseMinutes('35'), 35)
    assert.equal(parseMinutes(' 12 '), 12)
  })
})
