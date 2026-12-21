import { Injectable } from '@nestjs/common'
import { Database } from '../db/database'
import { isProductUnit } from '../meal-plan/meal-plan'
import { isNutritionBasis, isNutritionSource } from '../nutrition/nutrition'
import { normalizeIngredientName } from '../recipes/recipe-amount'
import { copyProduct, type Product, type ProductOwner, type ProductPatch } from './product'
import type { ProductListPage, ProductListQuery, ProductsStore } from './products-store'

const PRODUCT_COLUMNS = `id, name, brand, owner, default_unit, typical_piece_grams,
  kcal, protein, fat, carbs, nutrition_basis, nutrition_basis_grams, nutrition_source`

type ProductRow = {
  id: string
  name: string
  brand: string | null
  owner: string
  default_unit: string
  typical_piece_grams: number | string | null
  kcal: number | string | null
  protein: number | string | null
  fat: number | string | null
  carbs: number | string | null
  nutrition_basis: string | null
  nutrition_basis_grams: number | string | null
  nutrition_source: string | null
}

@Injectable()
export class PgProductsStore implements ProductsStore {
  constructor(private readonly database: Database) {}

  async list(query: ProductListQuery): Promise<ProductListPage> {
    const params: unknown[] = []
    const conditions: string[] = []

    if (query.scope === 'catalog') {
      params.push('system')
      conditions.push(`owner = $${params.length}`)
    } else if (query.scope === 'own') {
      params.push('user')
      conditions.push(`owner = $${params.length}`)
    }

    if (query.q !== '') {
      params.push(`%${query.q}%`)
      conditions.push(`(name ILIKE $${params.length} OR brand ILIKE $${params.length})`)
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

    const countResult = await this.database.pool.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM products ${where}`,
      params,
    )
    const total = Number(countResult.rows[0]?.count ?? '0')
    const offset = (query.page - 1) * query.pageSize

    const listParams = [...params, query.pageSize, offset]
    const limitIndex = params.length + 1
    const offsetIndex = params.length + 2
    const result = await this.database.pool.query<ProductRow>(
      `SELECT ${PRODUCT_COLUMNS}
       FROM products
       ${where}
       ORDER BY name ASC
       LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
      listParams,
    )

    return {
      items: result.rows.map((row) => this.toProduct(row)),
      total,
      page: query.page,
      pageSize: query.pageSize,
    }
  }

  async findById(id: string): Promise<Product | undefined> {
    const result = await this.database.pool.query<ProductRow>(
      `SELECT ${PRODUCT_COLUMNS}
       FROM products
       WHERE id = $1`,
      [id],
    )
    const row = result.rows[0]
    return row ? this.toProduct(row) : undefined
  }

  async findTypicalPieceGramsByName(name: string): Promise<number | null> {
    const result = await this.database.pool.query<ProductRow>(
      `SELECT ${PRODUCT_COLUMNS}
       FROM products
       WHERE typical_piece_grams IS NOT NULL
       ORDER BY name ASC`,
    )
    const normalized = normalizeIngredientName(name)
    const match = result.rows
      .map((row) => this.toProduct(row))
      .find((product) => normalizeIngredientName(product.name) === normalized)
    return match?.typicalPieceGrams ?? null
  }

  async insert(product: Product): Promise<Product> {
    await this.database.pool.query(
      `INSERT INTO products (
         id, name, brand, owner, default_unit, typical_piece_grams,
         kcal, protein, fat, carbs, nutrition_basis, nutrition_basis_grams, nutrition_source
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [
        product.id,
        product.name,
        product.brand,
        product.owner,
        product.defaultUnit,
        product.typicalPieceGrams,
        product.kcal,
        product.protein,
        product.fat,
        product.carbs,
        product.nutritionBasis,
        product.nutritionBasisGrams,
        product.nutritionSource,
      ],
    )
    return copyProduct(product)
  }

  async update(id: string, patch: ProductPatch): Promise<Product | undefined> {
    const sets: string[] = []
    const params: unknown[] = [id]
    if (patch.name !== undefined) {
      params.push(patch.name)
      sets.push(`name = $${params.length}`)
    }
    if (patch.brand !== undefined) {
      params.push(patch.brand)
      sets.push(`brand = $${params.length}`)
    }
    if (patch.defaultUnit !== undefined) {
      params.push(patch.defaultUnit)
      sets.push(`default_unit = $${params.length}`)
    }
    if (patch.typicalPieceGrams !== undefined) {
      params.push(patch.typicalPieceGrams)
      sets.push(`typical_piece_grams = $${params.length}`)
    }
    if (patch.kcal !== undefined) {
      params.push(patch.kcal)
      sets.push(`kcal = $${params.length}`)
    }
    if (patch.protein !== undefined) {
      params.push(patch.protein)
      sets.push(`protein = $${params.length}`)
    }
    if (patch.fat !== undefined) {
      params.push(patch.fat)
      sets.push(`fat = $${params.length}`)
    }
    if (patch.carbs !== undefined) {
      params.push(patch.carbs)
      sets.push(`carbs = $${params.length}`)
    }
    if (patch.nutritionBasis !== undefined) {
      params.push(patch.nutritionBasis)
      sets.push(`nutrition_basis = $${params.length}`)
    }
    if (patch.nutritionBasisGrams !== undefined) {
      params.push(patch.nutritionBasisGrams)
      sets.push(`nutrition_basis_grams = $${params.length}`)
    }
    if (patch.nutritionSource !== undefined) {
      params.push(patch.nutritionSource)
      sets.push(`nutrition_source = $${params.length}`)
    }

    if (sets.length === 0) {
      return this.findById(id)
    }

    const result = await this.database.pool.query<ProductRow>(
      `UPDATE products
       SET ${sets.join(', ')}
       WHERE id = $1 AND owner = 'user'
       RETURNING ${PRODUCT_COLUMNS}`,
      params,
    )
    const row = result.rows[0]
    return row ? this.toProduct(row) : undefined
  }

  async remove(id: string): Promise<boolean> {
    const result = await this.database.pool.query(
      `DELETE FROM products WHERE id = $1 AND owner = 'user'`,
      [id],
    )
    return (result.rowCount ?? 0) > 0
  }

  private toProduct(row: ProductRow): Product {
    if ((row.owner !== 'system' && row.owner !== 'user') || !isProductUnit(row.default_unit)) {
      throw new Error(`Некорректный продукт ${row.id}`)
    }
    const nutritionBasis =
      row.nutrition_basis === null
        ? null
        : isNutritionBasis(row.nutrition_basis)
          ? row.nutrition_basis
          : null
    if (row.nutrition_basis !== null && nutritionBasis === null) {
      throw new Error(`Некорректный nutrition_basis у продукта ${row.id}`)
    }
    const nutritionSource =
      row.nutrition_source === null
        ? null
        : isNutritionSource(row.nutrition_source)
          ? row.nutrition_source
          : null
    if (row.nutrition_source !== null && nutritionSource === null) {
      throw new Error(`Некорректный nutrition_source у продукта ${row.id}`)
    }
    return {
      id: row.id,
      name: row.name,
      brand: row.brand,
      owner: row.owner as ProductOwner,
      defaultUnit: row.default_unit,
      typicalPieceGrams: parseOptionalPositive(row.typical_piece_grams, 'typical_piece_grams'),
      kcal: parseOptionalNonNegative(row.kcal, 'kcal'),
      protein: parseOptionalNonNegative(row.protein, 'protein'),
      fat: parseOptionalNonNegative(row.fat, 'fat'),
      carbs: parseOptionalNonNegative(row.carbs, 'carbs'),
      nutritionBasis,
      nutritionBasisGrams: parseOptionalPositive(
        row.nutrition_basis_grams,
        'nutrition_basis_grams',
      ),
      nutritionSource,
    }
  }
}

function parseOptionalPositive(value: number | string | null, field: string): number | null {
  if (value === null) return null
  const parsed = typeof value === 'number' ? value : Number(value)
  if (!(parsed > 0) || !Number.isFinite(parsed)) {
    throw new Error(`Некорректный ${field}`)
  }
  return parsed
}

function parseOptionalNonNegative(value: number | string | null, field: string): number | null {
  if (value === null) return null
  const parsed = typeof value === 'number' ? value : Number(value)
  if (parsed < 0 || !Number.isFinite(parsed)) {
    throw new Error(`Некорректный ${field}`)
  }
  return parsed
}
