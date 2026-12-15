import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common'
import type { ShoppingList, ShoppingListItem } from './shopping-list'
import { ShoppingListService } from './shopping-list.service'

@Controller('shopping-list')
export class ShoppingListController {
  constructor(private readonly shoppingList: ShoppingListService) {}

  @Get()
  get(@Query('from') from?: string, @Query('to') to?: string): Promise<ShoppingList> {
    return this.shoppingList.getList({ from, to })
  }

  @Patch('items/:id')
  patch(
    @Param('id') id: string,
    @Body() body: unknown,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ): Promise<ShoppingListItem> {
    return this.shoppingList.patchItem(id, body, { from, to })
  }
}
