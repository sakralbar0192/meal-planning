import { Module } from '@nestjs/common'
import { DbModule } from './db/db.module'
import { MealPlanModule } from './meal-plan/meal-plan.module'
import { RecipesModule } from './recipes/recipes.module'
import { ShoppingListModule } from './shopping-list/shopping-list.module'

@Module({
  imports: [DbModule, RecipesModule, MealPlanModule, ShoppingListModule],
})
export class AppModule {}
