import { Injectable } from '@nestjs/common'
import { Database } from '../db/database'
import { DEFAULT_INGREDIENT_CATEGORY } from '../ingredient-ai/ingredient-categories'
import { isMealSlot, MEAL_SLOTS } from '../meal-plan/meal-plan'
import type { ShoppingListPeriod } from './shopping-list'
import { isEntryInShoppingPeriod } from './shopping-list-validation'
import type {
  PlanIngredientRow,
  ShoppingListOverlay,
  ShoppingListStore,
} from './shopping-list-store'

const SLOT_ORDER_SQL = `ARRAY[${MEAL_SLOTS.map((slot) => `'${slot}'`).join(', ')}]::text[]`

type OverlayRow = {
  source_key: string
  checked: boolean
}

type IngredientRow = {
  name: string
  amount: string
  category: string
  date: string
  slot: string
}

@Injectable()
export class PgShoppingListStore implements ShoppingListStore {
  constructor(private readonly database: Database) {}

  async listPlanIngredients(period: ShoppingListPeriod): Promise<PlanIngredientRow[]> {
    const result = await this.database.pool.query<IngredientRow>(
      `SELECT ri.name, ri.amount, ri.category, to_char(e.date, 'YYYY-MM-DD') AS date, e.slot
       FROM meal_plan_entries e
       JOIN recipe_ingredients ri ON ri.recipe_id = e.recipe_id
       WHERE e.date >= $1::date AND e.date <= $2::date
         AND (
           e.date > $1::date
           OR array_position(${SLOT_ORDER_SQL}, e.slot)
             >= array_position(${SLOT_ORDER_SQL}, $3::text)
         )
         AND (
           e.date < $2::date
           OR array_position(${SLOT_ORDER_SQL}, e.slot)
             <= array_position(${SLOT_ORDER_SQL}, $4::text)
         )
       ORDER BY ri.name ASC, ri.position ASC`,
      [period.from, period.to, period.fromSlot, period.toSlot],
    )
    return result.rows
      .filter((row) => {
        if (!isMealSlot(row.slot)) return false
        return isEntryInShoppingPeriod(String(row.date), row.slot, period)
      })
      .map((row) => ({
        name: row.name,
        amount: row.amount,
        category: row.category || DEFAULT_INGREDIENT_CATEGORY,
        date: String(row.date),
        slot: row.slot,
      }))
  }

  async listOverlays(period: ShoppingListPeriod): Promise<ShoppingListOverlay[]> {
    const result = await this.database.pool.query<OverlayRow>(
      `SELECT source_key, checked
       FROM shopping_list_overlays
       WHERE from_date = $1::date
         AND to_date = $2::date
         AND from_slot = $3
         AND to_slot = $4`,
      [period.from, period.to, period.fromSlot, period.toSlot],
    )
    return result.rows.map((row) => ({
      sourceKey: row.source_key,
      checked: row.checked,
    }))
  }

  async findOverlay(
    period: ShoppingListPeriod,
    sourceKey: string,
  ): Promise<ShoppingListOverlay | null> {
    const result = await this.database.pool.query<OverlayRow>(
      `SELECT source_key, checked
       FROM shopping_list_overlays
       WHERE from_date = $1::date
         AND to_date = $2::date
         AND from_slot = $3
         AND to_slot = $4
         AND source_key = $5`,
      [period.from, period.to, period.fromSlot, period.toSlot, sourceKey],
    )
    const row = result.rows[0]
    if (!row) return null
    return {
      sourceKey: row.source_key,
      checked: row.checked,
    }
  }

  async upsertOverlay(
    period: ShoppingListPeriod,
    sourceKey: string,
    checked: boolean,
  ): Promise<ShoppingListOverlay> {
    await this.database.pool.query(
      `INSERT INTO shopping_list_overlays
         (from_date, to_date, from_slot, to_slot, source_key, checked)
       VALUES ($1::date, $2::date, $3, $4, $5, $6)
       ON CONFLICT (from_date, to_date, from_slot, to_slot, source_key)
       DO UPDATE SET checked = EXCLUDED.checked`,
      [period.from, period.to, period.fromSlot, period.toSlot, sourceKey, checked],
    )
    return { sourceKey, checked }
  }
}
