import { Module } from '@nestjs/common'
import { FamilyController } from './family.controller'
import { FamilyService } from './family.service'
import { FAMILY_MEMBERS_STORE } from './family-members-store'
import { PgFamilyMembersStore } from './pg-family-members.store'

@Module({
  controllers: [FamilyController],
  providers: [
    FamilyService,
    PgFamilyMembersStore,
    { provide: FAMILY_MEMBERS_STORE, useExisting: PgFamilyMembersStore },
  ],
  exports: [FAMILY_MEMBERS_STORE],
})
export class FamilyModule {}
