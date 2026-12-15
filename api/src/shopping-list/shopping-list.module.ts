import { Module } from '@nestjs/common'
import { PgShoppingListStore } from './pg-shopping-list.store'
import { ShoppingListController } from './shopping-list.controller'
import { ShoppingListService } from './shopping-list.service'
import { SHOPPING_LIST_STORE } from './shopping-list-store'

@Module({
  controllers: [ShoppingListController],
  providers: [
    ShoppingListService,
    PgShoppingListStore,
    { provide: SHOPPING_LIST_STORE, useExisting: PgShoppingListStore },
  ],
})
export class ShoppingListModule {}
