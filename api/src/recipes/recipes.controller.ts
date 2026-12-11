import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put } from '@nestjs/common'
import type { Recipe } from './recipe'
import { RecipesService } from './recipes.service'

@Controller('recipes')
export class RecipesController {
  constructor(private readonly recipes: RecipesService) {}

  @Get()
  list(): Promise<Recipe[]> {
    return this.recipes.list()
  }

  @Get(':id')
  get(@Param('id') id: string): Promise<Recipe> {
    return this.recipes.get(id)
  }

  @Post()
  @HttpCode(201)
  create(@Body() body: unknown): Promise<Recipe> {
    return this.recipes.create(body)
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() body: unknown): Promise<Recipe> {
    return this.recipes.update(id, body)
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string): Promise<void> {
    return this.recipes.remove(id)
  }
}
