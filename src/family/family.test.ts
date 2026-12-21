import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  anthropometryHint,
  dailyNormLine,
  draftFromForm,
  emptyFamilyForm,
  formFromMember,
  LIGHT_SLOTS,
  MAIN_SLOTS,
  memberBadge,
  needsAnthropometryHint,
  parseDailyKcal,
  patchFromForm,
  slotKcalLine,
  slotLabel,
  type FamilyMember,
} from './family.ts'

const dad: FamilyMember = {
  id: 'dad',
  name: 'Папа',
  sex: 'm',
  birthDate: null,
  ageYears: 42,
  activity: 'moderate',
  heightCm: null,
  weightKg: null,
  isChild: false,
  dailyKcal: 2267,
  dailyKcalOverride: null,
  slotTargets: {
    breakfast: 100,
    snack: 50,
    lunch: 140,
    afternoon: 50,
    dinner: 100,
    late: 50,
  },
}

describe('family list labels', () => {
  it('marks adults and children and formats the daily norm', () => {
    assert.equal(memberBadge(false), 'Взрослый')
    assert.equal(memberBadge(true), 'Ребёнок · ВОЗ')
    assert.equal(dailyNormLine(2267), '2267 ккал / сутки')
  })
})

describe('family form parsing', () => {
  it('builds a draft from filled fields and keeps empty measures optional', () => {
    const form = {
      ...emptyFamilyForm(),
      name: '  Маша  ',
      sex: 'f' as const,
      ageYears: '10',
      heightCm: '',
      weightKg: '35,5',
    }
    assert.deepEqual(draftFromForm(form), {
      name: 'Маша',
      sex: 'f',
      ageYears: 10,
      activity: 'moderate',
      heightCm: null,
      weightKg: 35.5,
    })
  })

  it('rejects an empty name, missing age and a non-positive override', () => {
    assert.equal(draftFromForm(emptyFamilyForm()), null)
    assert.equal(parseDailyKcal('0'), null)
    assert.equal(parseDailyKcal('2200'), 2200)
  })

  it('sends the edited age and clears birth date on save', () => {
    const patch = patchFromForm(formFromMember(dad), 2200)
    assert.equal(patch?.ageYears, 42)
    assert.equal(patch?.birthDate, null)
    assert.equal(patch?.dailyKcal, 2200)
  })
})

describe('family norm and slots', () => {
  it('shows the adult hint when height or weight is missing', () => {
    assert.equal(needsAnthropometryHint(dad), true)
    assert.equal(anthropometryHint(false), 'Уточните рост и вес для более точной оценки')
    assert.equal(
      anthropometryHint(true),
      'Норма по ВОЗ · уточните рост и вес для более точной оценки',
    )
  })

  it('keeps mockup slot order and labels', () => {
    assert.deepEqual(MAIN_SLOTS, ['breakfast', 'lunch', 'dinner'])
    assert.deepEqual(LIGHT_SLOTS, ['snack', 'afternoon', 'late'])
    assert.equal(slotLabel('late'), 'Поздний ужин')
    assert.equal(slotKcalLine(dad.slotTargets.lunch), '140 ккал')
  })
})
