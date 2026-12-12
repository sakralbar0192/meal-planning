import { Module } from '@nestjs/common'
import { DbModule } from './db/db.module'
import { RecipesModule } from './recipes/recipes.module'

@Module({
  imports: [DbModule, RecipesModule],
})
export class AppModule {}
