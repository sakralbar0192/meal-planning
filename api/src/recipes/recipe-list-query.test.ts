import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ApiError } from '../common/api-error'
import { parseRecipeListQuery } from './recipe-list-query'

describe('parseRecipeListQuery', () => {
  it('applies defaults and trims q', () => {
    assert.deepEqual(parseRecipeListQuery({ q: '  паста  ' }), {
      q: 'паста',
      page: 1,
      pageSize: 20,
    })
  })

  it('parses page and pageSize', () => {
    assert.deepEqual(parseRecipeListQuery({ page: '2', pageSize: '10' }), {
      q: '',
      page: 2,
      pageSize: 10,
    })
  })

  it('rejects pageSize above the max', () => {
    assert.throws(
      () => parseRecipeListQuery({ pageSize: '101' }),
      (error: unknown) =>
        error instanceof ApiError &&
        error.code === 'VALIDATION_ERROR' &&
        error.message === 'pageSize не больше 100',
    )
  })

  it('rejects non-integer page', () => {
    assert.throws(
      () => parseRecipeListQuery({ page: 'abc' }),
      (error: unknown) =>
        error instanceof ApiError &&
        error.code === 'VALIDATION_ERROR' &&
        error.message === 'page должно быть целым числом',
    )
  })
})
