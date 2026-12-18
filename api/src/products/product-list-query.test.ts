import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ApiError } from '../common/api-error'
import { parseProductListQuery } from './product-list-query'

describe('parseProductListQuery', () => {
  it('applies defaults and trims q', () => {
    assert.deepEqual(parseProductListQuery({ q: '  хлеб  ' }), {
      q: 'хлеб',
      scope: 'all',
      page: 1,
      pageSize: 20,
    })
  })

  it('parses scope catalog and own', () => {
    assert.equal(parseProductListQuery({ scope: 'catalog' }).scope, 'catalog')
    assert.equal(parseProductListQuery({ scope: 'own' }).scope, 'own')
    assert.equal(parseProductListQuery({ scope: '  all  ' }).scope, 'all')
  })

  it('rejects invalid scope', () => {
    assert.throws(
      () => parseProductListQuery({ scope: 'mine' }),
      (error: unknown) =>
        error instanceof ApiError &&
        error.code === 'VALIDATION_ERROR' &&
        error.message === 'scope должен быть catalog, own или all',
    )
  })

  it('parses page and pageSize', () => {
    assert.deepEqual(parseProductListQuery({ page: '2', pageSize: '10' }), {
      q: '',
      scope: 'all',
      page: 2,
      pageSize: 10,
    })
  })

  it('rejects pageSize above the max', () => {
    assert.throws(
      () => parseProductListQuery({ pageSize: '101' }),
      (error: unknown) =>
        error instanceof ApiError &&
        error.code === 'VALIDATION_ERROR' &&
        error.message === 'pageSize не больше 100',
    )
  })

  it('rejects non-integer page', () => {
    assert.throws(
      () => parseProductListQuery({ page: 'abc' }),
      (error: unknown) =>
        error instanceof ApiError &&
        error.code === 'VALIDATION_ERROR' &&
        error.message === 'page должно быть целым числом',
    )
  })
})
