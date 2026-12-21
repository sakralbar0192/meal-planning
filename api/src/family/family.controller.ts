import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common'
import type { FamilyMember } from './family-member'
import { FamilyService } from './family.service'

@Controller('family/members')
export class FamilyController {
  constructor(private readonly family: FamilyService) {}

  @Get()
  list(): Promise<FamilyMember[]> {
    return this.family.list()
  }

  @Get(':id')
  get(@Param('id') id: string): Promise<FamilyMember> {
    return this.family.get(id)
  }

  @Post()
  @HttpCode(201)
  create(@Body() body: unknown): Promise<FamilyMember> {
    return this.family.create(body)
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: unknown): Promise<FamilyMember> {
    return this.family.update(id, body)
  }

  @Post(':id/recalculate-daily')
  recalculateDaily(@Param('id') id: string): Promise<FamilyMember> {
    return this.family.recalculateDaily(id)
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string): Promise<void> {
    return this.family.remove(id)
  }
}
