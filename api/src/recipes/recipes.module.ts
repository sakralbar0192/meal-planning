import { Module } from '@nestjs/common'
import { RecipesController } from './recipes.controller'
import { RecipesService } from './recipes.service'
import { InMemoryRecipesStore } from './recipes.store'

@Module({
  controllers: [RecipesController],
  providers: [InMemoryRecipesStore, RecipesService],
})
export class RecipesModule {}
