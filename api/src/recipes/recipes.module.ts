import { Module } from '@nestjs/common'
import { IngredientEnrichmentService } from '../ingredient-ai/ingredient-enrichment'
import { NutritionModule } from '../nutrition/nutrition.module'
import { PgRecipesStore } from './pg-recipes.store'
import { RecipesController } from './recipes.controller'
import { RecipesService } from './recipes.service'
import { RECIPES_STORE } from './recipes-store'

@Module({
  imports: [NutritionModule],
  controllers: [RecipesController],
  providers: [
    RecipesService,
    PgRecipesStore,
    IngredientEnrichmentService,
    { provide: RECIPES_STORE, useExisting: PgRecipesStore },
  ],
})
export class RecipesModule {}
