import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildInsertColumns } from './meal-plan-entry-map'
import { resolveProductRole, withResolvedProductRole } from './meal-plan'

describe('resolveProductRole', () => {
  it('defaults to main when the slot has no main', () => {
    assert.equal(resolveProductRole(undefined, false), 'main')
  })

  it('defaults to side when the slot already has a main', () => {
    assert.equal(resolveProductRole(undefined, true), 'side')
  })

  it('keeps an explicit role over the slot default', () => {
    assert.equal(resolveProductRole('main', true), 'main')
    assert.equal(resolveProductRole('side', false), 'side')
  })
})

describe('withResolvedProductRole → buildInsertColumns', () => {
  const base = {
    date: '2026-12-20',
    slot: 'lunch' as const,
    kind: 'product' as const,
    productId: 'product-1',
    quantity: 1,
  }

  it('solo product in empty slot becomes main', () => {
    const columns = buildInsertColumns(withResolvedProductRole(base, false))
    assert.equal(columns.kind, 'product')
    assert.equal(columns.role, 'main')
    assert.equal(columns.productId, 'product-1')
  })

  it('product beside an existing main becomes side', () => {
    const columns = buildInsertColumns(withResolvedProductRole(base, true))
    assert.equal(columns.role, 'side')
  })

  it('explicit role overrides the slot default', () => {
    assert.equal(
      buildInsertColumns(withResolvedProductRole({ ...base, role: 'main' }, true)).role,
      'main',
    )
    assert.equal(
      buildInsertColumns(withResolvedProductRole({ ...base, role: 'side' }, false)).role,
      'side',
    )
  })
})
