import type { FamilyMemberPatch, FamilyMemberRecord } from './family-member'

export const FAMILY_MEMBERS_STORE = Symbol('FAMILY_MEMBERS_STORE')

export interface FamilyMembersStore {
  list(): Promise<FamilyMemberRecord[]>
  findById(id: string): Promise<FamilyMemberRecord | undefined>
  insert(record: FamilyMemberRecord): Promise<FamilyMemberRecord>
  update(id: string, patch: FamilyMemberPatch): Promise<FamilyMemberRecord | undefined>
  clearDailyOverride(id: string): Promise<FamilyMemberRecord | undefined>
  remove(id: string): Promise<boolean>
}
