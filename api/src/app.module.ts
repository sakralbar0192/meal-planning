import { Module } from '@nestjs/common'
import { DbModule } from './db/db.module'
import { FamilyModule } from './family/family.module'
import { MealPlanModule } from './meal-plan/meal-plan.module'
import { NutritionModule } from './nutrition/nutrition.module'
import { ProductsModule } from './products/products.module'
import { RecipesModule } from './recipes/recipes.module'
import { ShoppingListModule } from './shopping-list/shopping-list.module'

@Module({
  imports: [
    DbModule,
    NutritionModule,
    RecipesModule,
    ProductsModule,
    FamilyModule,
    MealPlanModule,
    ShoppingListModule,
  ],
})
export class AppModule {}
