import { Injectable } from '@nestjs/common'
import { Database } from '../db/database'
import type {
  PlanIngredientRow,
  ShoppingListOverlay,
  ShoppingListStore,
} from './shopping-list-store'

type OverlayRow = {
  source_key: string
  checked: boolean
}

type IngredientRow = {
  name: string
  amount: string
}

@Injectable()
export class PgShoppingListStore implements ShoppingListStore {
  constructor(private readonly database: Database) {}

  async listPlanIngredients(from: string, to: string): Promise<PlanIngredientRow[]> {
    const result = await this.database.pool.query<IngredientRow>(
      `SELECT ri.name, ri.amount
       FROM meal_plan_entries e
       JOIN recipe_ingredients ri ON ri.recipe_id = e.recipe_id
       WHERE e.date >= $1::date AND e.date <= $2::date
       ORDER BY ri.name ASC, ri.position ASC`,
      [from, to],
    )
    return result.rows.map((row) => ({ name: row.name, amount: row.amount }))
  }

  async listOverlays(from: string, to: string): Promise<ShoppingListOverlay[]> {
    const result = await this.database.pool.query<OverlayRow>(
      `SELECT source_key, checked
       FROM shopping_list_overlays
       WHERE from_date = $1::date AND to_date = $2::date`,
      [from, to],
    )
    return result.rows.map((row) => ({
      sourceKey: row.source_key,
      checked: row.checked,
    }))
  }

  async findOverlay(
    from: string,
    to: string,
    sourceKey: string,
  ): Promise<ShoppingListOverlay | null> {
    const result = await this.database.pool.query<OverlayRow>(
      `SELECT source_key, checked
       FROM shopping_list_overlays
       WHERE from_date = $1::date AND to_date = $2::date AND source_key = $3`,
      [from, to, sourceKey],
    )
    const row = result.rows[0]
    if (!row) return null
    return {
      sourceKey: row.source_key,
      checked: row.checked,
    }
  }

  async upsertOverlay(
    from: string,
    to: string,
    sourceKey: string,
    checked: boolean,
  ): Promise<ShoppingListOverlay> {
    await this.database.pool.query(
      `INSERT INTO shopping_list_overlays (from_date, to_date, source_key, checked, hidden)
       VALUES ($1::date, $2::date, $3, $4, FALSE)
       ON CONFLICT (from_date, to_date, source_key)
       DO UPDATE SET checked = EXCLUDED.checked, hidden = FALSE`,
      [from, to, sourceKey, checked],
    )
    return { sourceKey, checked }
  }
}
