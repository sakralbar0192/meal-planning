import { Inject, Injectable } from '@nestjs/common'
import { badRequest, notFound } from '../common/api-error'
import {
  applyFamilyMemberPatch,
  createFamilyMemberRecord,
  toFamilyMember,
  type FamilyMember,
} from './family-member'
import {
  assertFamilyMemberAgeSource,
  parseFamilyMemberDraft,
  parseFamilyMemberPatch,
} from './family-member-validation'
import { FAMILY_MEMBERS_STORE, type FamilyMembersStore } from './family-members-store'

@Injectable()
export class FamilyService {
  constructor(@Inject(FAMILY_MEMBERS_STORE) private readonly store: FamilyMembersStore) {}

  async list(today = new Date()): Promise<FamilyMember[]> {
    const records = await this.store.list()
    return records.map((record) => this.present(record, today))
  }

  async get(id: string, today = new Date()): Promise<FamilyMember> {
    return this.present(await this.requireMember(id), today)
  }

  async create(body: unknown, today = new Date()): Promise<FamilyMember> {
    const draft = parseFamilyMemberDraft(body, today)
    const record = createFamilyMemberRecord(draft, crypto.randomUUID())
    const saved = await this.store.insert(record)
    return this.present(saved, today)
  }

  async update(id: string, body: unknown, today = new Date()): Promise<FamilyMember> {
    const existing = await this.requireMember(id)
    const patch = parseFamilyMemberPatch(body, today)
    const next = applyFamilyMemberPatch(existing, patch)
    assertFamilyMemberAgeSource(next)
    const saved = await this.store.update(existing.id, patch)
    if (!saved) {
      throw notFound('Член семьи не найден')
    }
    return this.present(saved, today)
  }

  async recalculateDaily(id: string, today = new Date()): Promise<FamilyMember> {
    await this.requireMember(id)
    const saved = await this.store.clearDailyOverride(id)
    if (!saved) {
      throw notFound('Член семьи не найден')
    }
    return this.present(saved, today)
  }

  async remove(id: string): Promise<void> {
    await this.requireMember(id)
    if (!(await this.store.remove(id))) {
      throw notFound('Член семьи не найден')
    }
  }

  private async requireMember(id: string) {
    const record = await this.store.findById(id)
    if (!record) {
      throw notFound('Член семьи не найден')
    }
    return record
  }

  private present(record: Parameters<typeof toFamilyMember>[0], today: Date): FamilyMember {
    try {
      return toFamilyMember(record, today)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Некорректные данные члена семьи'
      throw badRequest(message)
    }
  }
}
