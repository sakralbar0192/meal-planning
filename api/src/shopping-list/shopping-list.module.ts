import { Module } from '@nestjs/common'
import { FamilyModule } from '../family/family.module'
import { MealPlanModule } from '../meal-plan/meal-plan.module'
import { ProductsModule } from '../products/products.module'
import { RecipesModule } from '../recipes/recipes.module'
import { PgShoppingListStore } from './pg-shopping-list.store'
import { ShoppingListController } from './shopping-list.controller'
import { ShoppingListService } from './shopping-list.service'
import { SHOPPING_LIST_STORE } from './shopping-list-store'

@Module({
  imports: [MealPlanModule, RecipesModule, ProductsModule, FamilyModule],
  controllers: [ShoppingListController],
  providers: [
    ShoppingListService,
    PgShoppingListStore,
    { provide: SHOPPING_LIST_STORE, useExisting: PgShoppingListStore },
  ],
})
export class ShoppingListModule {}
