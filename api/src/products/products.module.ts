import { Module } from '@nestjs/common'
import { NutritionModule } from '../nutrition/nutrition.module'
import { PgProductsStore } from './pg-products.store'
import { ProductsController } from './products.controller'
import { ProductsService } from './products.service'
import { PRODUCTS_STORE } from './products-store'

@Module({
  imports: [NutritionModule],
  controllers: [ProductsController],
  providers: [
    ProductsService,
    PgProductsStore,
    { provide: PRODUCTS_STORE, useExisting: PgProductsStore },
  ],
  exports: [PRODUCTS_STORE],
})
export class ProductsModule {}
