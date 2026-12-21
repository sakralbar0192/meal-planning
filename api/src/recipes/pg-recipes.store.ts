import { Injectable, OnModuleInit } from '@nestjs/common'
import type { PoolClient } from 'pg'
import { Database } from '../db/database'
import { DEFAULT_INGREDIENT_CATEGORY } from '../ingredient-ai/ingredient-categories'
import type { IngredientAiRunRecord } from '../ingredient-ai/ingredient-enrichment'
import { isNutritionSource, type NutritionSource } from '../nutrition/nutrition'
import { extractUnit } from './recipe-amount'
import { copyRecipe, type Ingredient, type Recipe, type Step } from './recipe'
import type { RecipeListPage, RecipeListQuery, RecipesStore } from './recipes-store'
import { sampleRecipes } from './sample-recipes'

type RecipeRow = {
  id: string
  title: string
  description: string
  minutes: number
  servings: number
}

type IngredientRow = {
  id: string
  recipe_id: string
  name: string
  amount: string
  category: string
  name_original: string | null
  ai_run_id: string | null
  position: number
  kcal: number | string | null
  protein: number | string | null
  fat: number | string | null
  carbs: number | string | null
  nutrition_source: string | null
  amount_grams: number | string | null
}

type StepRow = {
  id: string
  recipe_id: string
  text: string
  position: number
}

@Injectable()
export class PgRecipesStore implements RecipesStore, OnModuleInit {
  constructor(private readonly database: Database) {}

  async onModuleInit(): Promise<void> {
    await this.seedIfEmpty()
    await this.fillEmptySampleRecipes()
  }

  async list(query: RecipeListQuery): Promise<RecipeListPage> {
    const params: unknown[] = []
    let where = ''
    if (query.q !== '') {
      params.push(`%${query.q}%`)
      where = `WHERE title ILIKE $${params.length}`
    }

    const countResult = await this.database.pool.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM recipes ${where}`,
      params,
    )
    const total = Number(countResult.rows[0]?.count ?? '0')
    const offset = (query.page - 1) * query.pageSize

    const listParams = [...params, query.pageSize, offset]
    const limitIndex = params.length + 1
    const offsetIndex = params.length + 2
    const recipesResult = await this.database.pool.query<RecipeRow>(
      `SELECT id, title, description, minutes, servings
       FROM recipes
       ${where}
       ORDER BY title ASC
       LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
      listParams,
    )

    if (recipesResult.rows.length === 0) {
      return { items: [], total, page: query.page, pageSize: query.pageSize }
    }

    const ids = recipesResult.rows.map((row) => row.id)
    const { ingredientsByRecipe, stepsByRecipe } = await this.loadChildren(ids)
    const items = recipesResult.rows.map((row) =>
      this.toRecipe(row, ingredientsByRecipe.get(row.id) ?? [], stepsByRecipe.get(row.id) ?? []),
    )

    return { items, total, page: query.page, pageSize: query.pageSize }
  }

  async findById(id: string): Promise<Recipe | undefined> {
    const recipesResult = await this.database.pool.query<RecipeRow>(
      `SELECT id, title, description, minutes, servings
       FROM recipes
       WHERE id = $1`,
      [id],
    )
    const row = recipesResult.rows[0]
    if (!row) return undefined

    const { ingredientsByRecipe, stepsByRecipe } = await this.loadChildren([id])
    return this.toRecipe(row, ingredientsByRecipe.get(id) ?? [], stepsByRecipe.get(id) ?? [])
  }

  async insert(recipe: Recipe): Promise<Recipe> {
    const client = await this.database.pool.connect()
    try {
      await client.query('BEGIN')
      await this.insertRecipe(client, recipe)
      await client.query('COMMIT')
      return copyRecipe(recipe)
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }

  async replace(id: string, recipe: Recipe): Promise<Recipe | undefined> {
    const client = await this.database.pool.connect()
    try {
      await client.query('BEGIN')
      const updated = await client.query(
        `UPDATE recipes
         SET title = $2, description = $3, minutes = $4, servings = $5
         WHERE id = $1`,
        [id, recipe.title, recipe.description, recipe.minutes, recipe.servings],
      )
      if (updated.rowCount === 0) {
        await client.query('ROLLBACK')
        return undefined
      }

      await client.query(`DELETE FROM recipe_ingredients WHERE recipe_id = $1`, [id])
      await client.query(`DELETE FROM recipe_steps WHERE recipe_id = $1`, [id])
      await this.insertChildren(client, { ...recipe, id })
      await client.query('COMMIT')
      return copyRecipe({ ...recipe, id })
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }

  async remove(id: string): Promise<boolean> {
    const result = await this.database.pool.query(`DELETE FROM recipes WHERE id = $1`, [id])
    return (result.rowCount ?? 0) > 0
  }

  async listIngredientNames(): Promise<string[]> {
    const result = await this.database.pool.query<{ name: string }>(
      `SELECT TRIM(name) AS name
       FROM recipe_ingredients
       WHERE TRIM(name) <> ''
       GROUP BY TRIM(name)
       ORDER BY MIN(LOWER(TRIM(name))) ASC`,
    )
    return result.rows.map((row) => row.name)
  }

  async listUnits(): Promise<string[]> {
    const result = await this.database.pool.query<{ amount: string }>(
      `SELECT amount FROM recipe_ingredients`,
    )
    const seen = new Set<string>()
    const units: string[] = []
    for (const row of result.rows) {
      const unit = extractUnit(row.amount)
      if (unit === '') continue
      const key = unit.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      units.push(unit)
    }
    units.sort((a, b) => a.localeCompare(b, 'ru', { sensitivity: 'base' }))
    return units
  }

  async listIngredientNamesByCategory(): Promise<Map<string, string[]>> {
    const result = await this.database.pool.query<{ category: string; name: string }>(
      `SELECT category, TRIM(name) AS name
       FROM recipe_ingredients
       WHERE TRIM(name) <> ''
       GROUP BY category, TRIM(name)
       ORDER BY category ASC, MIN(LOWER(TRIM(name))) ASC`,
    )
    const map = new Map<string, string[]>()
    for (const row of result.rows) {
      const category = row.category || DEFAULT_INGREDIENT_CATEGORY
      const list = map.get(category) ?? []
      list.push(row.name)
      map.set(category, list)
    }
    return map
  }

  async insertAiRun(run: IngredientAiRunRecord): Promise<void> {
    await this.database.pool.query(
      `INSERT INTO ingredient_ai_runs
         (id, recipe_id, model, status, summary, decisions_json, request_excerpt, response_excerpt)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8)`,
      [
        run.id,
        run.recipeId,
        run.model,
        run.status,
        run.summary,
        JSON.stringify(run.decisions),
        run.requestExcerpt,
        run.responseExcerpt,
      ],
    )
  }

  private async seedIfEmpty(): Promise<void> {
    const count = await this.database.pool.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM recipes`,
    )
    if (Number(count.rows[0]?.count ?? '0') > 0) return

    const client = await this.database.pool.connect()
    try {
      await client.query('BEGIN')
      for (const recipe of sampleRecipes) {
        await this.insertRecipe(client, copyRecipe(recipe))
      }
      await client.query('COMMIT')
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }

  /** Seed-заготовки без ингредиентов ломали список покупок по ранним слотам. */
  private async fillEmptySampleRecipes(): Promise<void> {
    const client = await this.database.pool.connect()
    try {
      await client.query('BEGIN')
      for (const sample of sampleRecipes) {
        if (sample.ingredients.length === 0) continue
        const existing = await client.query<{ id: string }>(
          `SELECT id FROM recipes WHERE id = $1`,
          [sample.id],
        )
        if (!existing.rows[0]) continue
        const count = await client.query<{ count: string }>(
          `SELECT COUNT(*)::text AS count FROM recipe_ingredients WHERE recipe_id = $1`,
          [sample.id],
        )
        if (Number(count.rows[0]?.count ?? '0') > 0) continue
        await client.query(`DELETE FROM recipe_steps WHERE recipe_id = $1`, [sample.id])
        await this.insertChildren(client, copyRecipe(sample))
      }
      await client.query('COMMIT')
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }

  private async insertRecipe(client: PoolClient, recipe: Recipe): Promise<void> {
    await client.query(
      `INSERT INTO recipes (id, title, description, minutes, servings)
       VALUES ($1, $2, $3, $4, $5)`,
      [recipe.id, recipe.title, recipe.description, recipe.minutes, recipe.servings],
    )
    await this.insertChildren(client, recipe)
  }

  private async insertChildren(client: PoolClient, recipe: Recipe): Promise<void> {
    for (const [index, ingredient] of recipe.ingredients.entries()) {
      await client.query(
        `INSERT INTO recipe_ingredients
           (id, recipe_id, name, amount, category, name_original, ai_run_id, position,
            kcal, protein, fat, carbs, nutrition_source, amount_grams)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
        [
          ingredient.id,
          recipe.id,
          ingredient.name,
          ingredient.amount,
          ingredient.category || DEFAULT_INGREDIENT_CATEGORY,
          ingredient.nameOriginal ?? null,
          ingredient.aiRunId ?? null,
          index,
          ingredient.kcal ?? null,
          ingredient.protein ?? null,
          ingredient.fat ?? null,
          ingredient.carbs ?? null,
          ingredient.nutritionSource ?? null,
          ingredient.amountGrams ?? null,
        ],
      )
    }
    for (const [index, step] of recipe.steps.entries()) {
      await client.query(
        `INSERT INTO recipe_steps (id, recipe_id, text, position)
         VALUES ($1, $2, $3, $4)`,
        [step.id, recipe.id, step.text, index],
      )
    }
  }

  private async loadChildren(recipeIds: readonly string[]): Promise<{
    ingredientsByRecipe: Map<string, Ingredient[]>
    stepsByRecipe: Map<string, Step[]>
  }> {
    const ingredientsResult = await this.database.pool.query<IngredientRow>(
      `SELECT id, recipe_id, name, amount, category, name_original, ai_run_id, position,
              kcal, protein, fat, carbs, nutrition_source, amount_grams
       FROM recipe_ingredients
       WHERE recipe_id = ANY($1::text[])
       ORDER BY recipe_id ASC, position ASC`,
      [recipeIds],
    )
    const stepsResult = await this.database.pool.query<StepRow>(
      `SELECT id, recipe_id, text, position
       FROM recipe_steps
       WHERE recipe_id = ANY($1::text[])
       ORDER BY recipe_id ASC, position ASC`,
      [recipeIds],
    )

    const ingredientsByRecipe = new Map<string, Ingredient[]>()
    for (const row of ingredientsResult.rows) {
      const list = ingredientsByRecipe.get(row.recipe_id) ?? []
      list.push({
        id: row.id,
        name: row.name,
        amount: row.amount,
        category: row.category || DEFAULT_INGREDIENT_CATEGORY,
        nameOriginal: row.name_original,
        aiRunId: row.ai_run_id,
        kcal: parseOptionalMacro(row.kcal),
        protein: parseOptionalMacro(row.protein),
        fat: parseOptionalMacro(row.fat),
        carbs: parseOptionalMacro(row.carbs),
        nutritionSource: parseNutritionSource(row.nutrition_source),
        amountGrams: parseOptionalAmountGrams(row.amount_grams),
      })
      ingredientsByRecipe.set(row.recipe_id, list)
    }

    const stepsByRecipe = new Map<string, Step[]>()
    for (const row of stepsResult.rows) {
      const list = stepsByRecipe.get(row.recipe_id) ?? []
      list.push({ id: row.id, text: row.text })
      stepsByRecipe.set(row.recipe_id, list)
    }

    return { ingredientsByRecipe, stepsByRecipe }
  }

  private toRecipe(
    row: RecipeRow,
    ingredients: readonly Ingredient[],
    steps: readonly Step[],
  ): Recipe {
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      minutes: row.minutes,
      servings: row.servings,
      ingredients: ingredients.map((ingredient) => ({ ...ingredient })),
      steps: steps.map((step) => ({ ...step })),
    }
  }
}

function parseOptionalMacro(value: number | string | null): number | null {
  if (value === null) return null
  const parsed = typeof value === 'number' ? value : Number(value)
  if (parsed < 0 || !Number.isFinite(parsed)) {
    throw new Error('Некорректное значение КБЖУ ингредиента')
  }
  return parsed
}

function parseOptionalAmountGrams(value: number | string | null): number | null {
  if (value === null) return null
  const parsed = typeof value === 'number' ? value : Number(value)
  if (!(parsed > 0) || !Number.isFinite(parsed)) {
    throw new Error('Некорректный amount_grams')
  }
  return parsed
}

function parseNutritionSource(value: string | null): NutritionSource | null {
  if (value === null) return null
  if (!isNutritionSource(value)) {
    throw new Error('Некорректный nutrition_source ингредиента')
  }
  return value
}
