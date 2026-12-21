import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ageYearsFromBirthDate, effectiveAgeYears } from './family-age'

describe('ageYearsFromBirthDate', () => {
  it('counts full years and waits for the birthday', () => {
    const today = new Date(2026, 11, 21)
    assert.equal(ageYearsFromBirthDate('2008-12-21', today), 18)
    assert.equal(ageYearsFromBirthDate('2008-12-22', today), 17)
  })
})

describe('effectiveAgeYears', () => {
  it('prefers birth date when both date and age are stored', () => {
    const today = new Date(2026, 11, 21)
    assert.equal(effectiveAgeYears({ birthDate: '2016-01-01', ageYears: 40 }, today), 10)
  })
})
