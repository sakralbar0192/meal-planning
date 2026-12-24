import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common'
import type { MealPlanEntry } from './meal-plan'
import { MealPlanService } from './meal-plan.service'

@Controller('meal-plan')
export class MealPlanController {
  constructor(private readonly mealPlan: MealPlanService) {}

  @Get()
  list(@Query('from') from?: string, @Query('to') to?: string): Promise<MealPlanEntry[]> {
    return this.mealPlan.list({ from, to })
  }

  @Post()
  @HttpCode(201)
  create(@Body() body: unknown): Promise<MealPlanEntry> {
    return this.mealPlan.create(body)
  }

  @Patch(':id')
  patch(@Param('id') id: string, @Body() body: unknown): Promise<MealPlanEntry> {
    return this.mealPlan.patch(id, body)
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string): Promise<void> {
    return this.mealPlan.remove(id)
  }
}
