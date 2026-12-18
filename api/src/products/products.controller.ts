import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common'
import type { Product } from './product'
import type { ProductListPage } from './products-store'
import { ProductsService } from './products.service'

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  list(
    @Query('q') q?: string,
    @Query('scope') scope?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ): Promise<ProductListPage> {
    return this.products.list({ q, scope, page, pageSize })
  }

  @Get(':id')
  get(@Param('id') id: string): Promise<Product> {
    return this.products.get(id)
  }

  @Post()
  @HttpCode(201)
  create(@Body() body: unknown): Promise<Product> {
    return this.products.create(body)
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: unknown): Promise<Product> {
    return this.products.update(id, body)
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string): Promise<void> {
    return this.products.remove(id)
  }
}
