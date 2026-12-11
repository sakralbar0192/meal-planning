import { Module } from '@nestjs/common'
import { PgRecipesStore } from './pg-recipes.store'
import { RecipesController } from './recipes.controller'
import { RecipesService } from './recipes.service'
import { RECIPES_STORE } from './recipes-store'

@Module({
  controllers: [RecipesController],
  providers: [
    RecipesService,
    PgRecipesStore,
    { provide: RECIPES_STORE, useExisting: PgRecipesStore },
  ],
})
export class RecipesModule {}
