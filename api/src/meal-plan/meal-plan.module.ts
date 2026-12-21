import { Module } from '@nestjs/common'
import { MealPlanController } from './meal-plan.controller'
import { MealPlanService } from './meal-plan.service'
import { MEAL_PLAN_STORE } from './meal-plan-store'
import { PgMealPlanStore } from './pg-meal-plan.store'

@Module({
  controllers: [MealPlanController],
  providers: [
    MealPlanService,
    PgMealPlanStore,
    { provide: MEAL_PLAN_STORE, useExisting: PgMealPlanStore },
  ],
  exports: [MEAL_PLAN_STORE],
})
export class MealPlanModule {}
