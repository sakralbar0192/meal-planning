import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ApiError } from '../common/api-error'
import { parseFamilyMemberDraft, parseFamilyMemberPatch } from './family-member-validation'

const today = new Date(2026, 11, 21)

function validDraft(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Папа',
    sex: 'm',
    ageYears: 40,
    activity: 'moderate',
    ...overrides,
  }
}

describe('parseFamilyMemberDraft', () => {
  it('accepts a valid draft and trims the name', () => {
    const draft = parseFamilyMemberDraft(
      validDraft({
        name: '  Папа  ',
        heightCm: '180',
        weightKg: 80,
      }),
      today,
    )
    assert.deepEqual(draft, {
      name: 'Папа',
      sex: 'm',
      birthDate: null,
      ageYears: 40,
      activity: 'moderate',
      heightCm: 180,
      weightKg: 80,
    })
  })

  it('accepts a birth date and keeps age optional', () => {
    const draft = parseFamilyMemberDraft(
      validDraft({ ageYears: undefined, birthDate: '2016-06-01' }),
      today,
    )
    assert.equal(draft.birthDate, '2016-06-01')
    assert.equal(draft.ageYears, null)
  })

  it('rejects an empty name, unknown sex and missing age source', () => {
    assert.throws(
      () => parseFamilyMemberDraft(validDraft({ name: '  ' }), today),
      (error: unknown) => error instanceof ApiError && error.message.includes('имя'),
    )
    assert.throws(
      () => parseFamilyMemberDraft(validDraft({ sex: 'x' }), today),
      (error: unknown) => error instanceof ApiError && error.message.includes('пол'),
    )
    assert.throws(
      () => parseFamilyMemberDraft(validDraft({ ageYears: undefined }), today),
      (error: unknown) => error instanceof ApiError && error.message.includes('возраст'),
    )
  })

  it('rejects a future birth date and non-positive measures', () => {
    assert.throws(
      () => parseFamilyMemberDraft(validDraft({ birthDate: '2027-01-01' }), today),
      (error: unknown) => error instanceof ApiError && error.message.includes('будущем'),
    )
    assert.throws(
      () => parseFamilyMemberDraft(validDraft({ heightCm: 0 }), today),
      (error: unknown) => error instanceof ApiError && error.message.includes('Рост'),
    )
    assert.throws(
      () => parseFamilyMemberDraft(validDraft({ weightKg: -1 }), today),
      (error: unknown) => error instanceof ApiError && error.message.includes('Вес'),
    )
  })
})

describe('parseFamilyMemberPatch', () => {
  it('accepts a daily override and rejects a non-positive norm', () => {
    assert.deepEqual(parseFamilyMemberPatch({ dailyKcal: 2200 }, today), { dailyKcal: 2200 })
    assert.throws(
      () => parseFamilyMemberPatch({ dailyKcal: 0 }, today),
      (error: unknown) => error instanceof ApiError && error.message.includes('Суточная норма'),
    )
  })
})
