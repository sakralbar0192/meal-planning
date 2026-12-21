import { Module } from '@nestjs/common'
import { IngredientEnrichmentService } from '../ingredient-ai/ingredient-enrichment'
import { AmountGramsSuggestService } from '../nutrition/amount-grams-suggest'
import { NutritionModule } from '../nutrition/nutrition.module'
import { ProductsModule } from '../products/products.module'
import { PgRecipesStore } from './pg-recipes.store'
import { RecipesController } from './recipes.controller'
import { RecipesService } from './recipes.service'
import { RECIPES_STORE } from './recipes-store'

@Module({
  imports: [NutritionModule, ProductsModule],
  controllers: [RecipesController],
  providers: [
    RecipesService,
    AmountGramsSuggestService,
    PgRecipesStore,
    IngredientEnrichmentService,
    { provide: RECIPES_STORE, useExisting: PgRecipesStore },
  ],
  exports: [RECIPES_STORE],
})
export class RecipesModule {}
