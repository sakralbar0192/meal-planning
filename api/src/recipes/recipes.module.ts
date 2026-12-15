import { Module } from '@nestjs/common'
import { IngredientEnrichmentService } from '../ingredient-ai/ingredient-enrichment'
import { PgRecipesStore } from './pg-recipes.store'
import { RecipesController } from './recipes.controller'
import { RecipesService } from './recipes.service'
import { RECIPES_STORE } from './recipes-store'

@Module({
  controllers: [RecipesController],
  providers: [
    RecipesService,
    PgRecipesStore,
    IngredientEnrichmentService,
    { provide: RECIPES_STORE, useExisting: PgRecipesStore },
  ],
})
export class RecipesModule {}
