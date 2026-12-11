import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query } from '@nestjs/common'
import type { Recipe } from './recipe'
import type { RecipeListPage } from './recipes-store'
import { RecipesService } from './recipes.service'

@Controller('recipes')
export class RecipesController {
  constructor(private readonly recipes: RecipesService) {}

  @Get()
  list(
    @Query('q') q?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ): Promise<RecipeListPage> {
    return this.recipes.list({ q, page, pageSize })
  }

  @Get('ingredient-names')
  listIngredientNames(): Promise<string[]> {
    return this.recipes.listIngredientNames()
  }

  @Get('units')
  listUnits(): Promise<string[]> {
    return this.recipes.listUnits()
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
