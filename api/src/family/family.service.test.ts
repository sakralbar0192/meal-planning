import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ApiError } from '../common/api-error'
import { calcDailyNorm, slotTargetsFromDailyKcal } from '../nutrition/family-norms'
import { CHILD_DAILY_KCAL_STUB } from '../nutrition/family-norms-config'
import {
  applyFamilyMemberPatch,
  copyFamilyMemberRecord,
  type FamilyMemberPatch,
  type FamilyMemberRecord,
} from './family-member'
import type { FamilyMembersStore } from './family-members-store'
import { FamilyService } from './family.service'

const today = new Date(2026, 11, 21)

class MemoryFamilyMembersStore implements FamilyMembersStore {
  private readonly members = new Map<string, FamilyMemberRecord>()

  async list(): Promise<FamilyMemberRecord[]> {
    return [...this.members.values()]
      .map((record) => copyFamilyMemberRecord(record))
      .sort(
        (left, right) =>
          left.name.localeCompare(right.name, 'ru') || left.id.localeCompare(right.id),
      )
  }

  async findById(id: string): Promise<FamilyMemberRecord | undefined> {
    const record = this.members.get(id)
    return record ? copyFamilyMemberRecord(record) : undefined
  }

  async insert(record: FamilyMemberRecord): Promise<FamilyMemberRecord> {
    this.members.set(record.id, copyFamilyMemberRecord(record))
    return copyFamilyMemberRecord(record)
  }

  async update(id: string, patch: FamilyMemberPatch): Promise<FamilyMemberRecord | undefined> {
    const existing = this.members.get(id)
    if (!existing) return undefined
    const next = applyFamilyMemberPatch(existing, patch)
    this.members.set(id, next)
    return copyFamilyMemberRecord(next)
  }

  async clearDailyOverride(id: string): Promise<FamilyMemberRecord | undefined> {
    const existing = this.members.get(id)
    if (!existing) return undefined
    const next = { ...existing, dailyKcalOverride: null }
    this.members.set(id, next)
    return copyFamilyMemberRecord(next)
  }

  async remove(id: string): Promise<boolean> {
    return this.members.delete(id)
  }
}

function createService(): FamilyService {
  return new FamilyService(new MemoryFamilyMembersStore())
}

describe('FamilyService', () => {
  it('creates an adult and a child with calculated norms and slots', async () => {
    const service = createService()
    const dad = await service.create(
      {
        name: 'Папа',
        sex: 'm',
        ageYears: 40,
        activity: 'moderate',
        heightCm: 180,
        weightKg: 80,
      },
      today,
    )
    const daughter = await service.create(
      {
        name: 'Дочка',
        sex: 'f',
        ageYears: 10,
        activity: 'high',
        heightCm: 140,
        weightKg: 35,
      },
      today,
    )

    const dadNorm = calcDailyNorm({
      ageYears: 40,
      sex: 'm',
      activity: 'moderate',
      heightCm: 180,
      weightKg: 80,
    })
    assert.equal(dad.isChild, false)
    assert.equal(dad.dailyKcal, dadNorm.dailyKcal)
    assert.deepEqual(dad.slotTargets, dadNorm.slotTargets)

    assert.equal(daughter.isChild, true)
    assert.equal(daughter.dailyKcal, CHILD_DAILY_KCAL_STUB.f[10])
    assert.deepEqual(daughter.slotTargets, slotTargetsFromDailyKcal(CHILD_DAILY_KCAL_STUB.f[10]!))
  })

  it('keeps an override through a profile patch and clears it on recalculate', async () => {
    const service = createService()
    const dad = await service.create(
      {
        name: 'Папа',
        sex: 'm',
        ageYears: 40,
        activity: 'moderate',
        heightCm: 180,
        weightKg: 80,
      },
      today,
    )
    const calculated = dad.dailyKcal

    const overridden = await service.update(dad.id, { dailyKcal: 2200 }, today)
    assert.equal(overridden.dailyKcal, 2200)
    assert.equal(overridden.dailyKcalOverride, 2200)
    assert.deepEqual(overridden.slotTargets, slotTargetsFromDailyKcal(2200))

    const patched = await service.update(dad.id, { weightKg: 90, activity: 'high' }, today)
    assert.equal(patched.dailyKcal, 2200)
    assert.equal(patched.dailyKcalOverride, 2200)
    assert.deepEqual(patched.slotTargets, slotTargetsFromDailyKcal(2200))
    assert.equal(patched.weightKg, 90)

    const recalculated = await service.recalculateDaily(dad.id, today)
    assert.equal(recalculated.dailyKcalOverride, null)
    assert.notEqual(recalculated.dailyKcal, 2200)
    assert.equal(
      recalculated.dailyKcal,
      calcDailyNorm({
        ageYears: 40,
        sex: 'm',
        activity: 'high',
        heightCm: 180,
        weightKg: 90,
      }).dailyKcal,
    )
    assert.notEqual(recalculated.dailyKcal, calculated)
  })

  it('uses birth date for age and rejects an unknown member', async () => {
    const service = createService()
    const child = await service.create(
      {
        name: 'Дочка',
        sex: 'f',
        birthDate: '2009-12-22',
        ageYears: 40,
        activity: 'low',
      },
      today,
    )
    assert.equal(child.ageYears, 16)
    assert.equal(child.isChild, true)
    assert.equal(child.dailyKcal, CHILD_DAILY_KCAL_STUB.f[16])

    await assert.rejects(
      () => service.get('missing', today),
      (error: unknown) => error instanceof ApiError && error.status === 404,
    )
  })
})
