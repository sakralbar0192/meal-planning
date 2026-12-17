import { Injectable } from '@nestjs/common'
import type { PoolClient } from 'pg'
import { Database } from '../db/database'
import { buildInsertColumns, mapEntryRow, type MealPlanEntryRow } from './meal-plan-entry-map'
import {
  isProductEntryDraft,
  withResolvedProductRole,
  type MealPlanEntry,
  type MealPlanEntryDraft,
  type MealPlanEntryPatch,
  type MealPlanMoveDraft,
  type MealSlot,
} from './meal-plan'
import type { MealPlanStore } from './meal-plan-store'

type SlotRow = {
  id: string
  position: number
}

const ENTRY_SELECT = `SELECT e.id,
              to_char(e.date, 'YYYY-MM-DD') AS date,
              e.slot,
              e.position,
              e.kind,
              e.role,
              e.recipe_id,
              r.title AS recipe_title,
              r.minutes AS recipe_minutes,
              e.product_id,
              p.name AS product_name,
              p.default_unit AS product_default_unit,
              e.quantity,
              e.unit
       FROM meal_plan_entries e
       LEFT JOIN recipes r ON r.id = e.recipe_id
       LEFT JOIN products p ON p.id = e.product_id`

@Injectable()
export class PgMealPlanStore implements MealPlanStore {
  constructor(private readonly database: Database) {}

  async listByRange(from: string, to: string): Promise<MealPlanEntry[]> {
    const result = await this.database.pool.query<MealPlanEntryRow>(
      `${ENTRY_SELECT}
       WHERE e.date >= $1::date AND e.date <= $2::date
       ORDER BY e.date ASC,
                CASE e.slot
                  WHEN 'breakfast' THEN 0
                  WHEN 'snack' THEN 1
                  WHEN 'lunch' THEN 2
                  WHEN 'afternoon' THEN 3
                  WHEN 'dinner' THEN 4
                  WHEN 'late' THEN 5
                  ELSE 6
                END ASC,
                e.position ASC`,
      [from, to],
    )
    return result.rows.map((row) => mapEntryRow(row))
  }

  async findById(id: string): Promise<MealPlanEntry | null> {
    const result = await this.database.pool.query<MealPlanEntryRow>(
      `${ENTRY_SELECT}
       WHERE e.id = $1`,
      [id],
    )
    const row = result.rows[0]
    return row ? mapEntryRow(row) : null
  }

  async insert(draft: MealPlanEntryDraft, id: string): Promise<MealPlanEntry> {
    const client = await this.database.pool.connect()
    try {
      await client.query('BEGIN')
      await client.query(`SELECT pg_advisory_xact_lock(hashtext($1 || '|' || $2))`, [
        draft.date,
        draft.slot,
      ])

      const insertDraft = isProductEntryDraft(draft)
        ? withResolvedProductRole(draft, await this.slotHasMain(client, draft.date, draft.slot))
        : draft
      const columns = buildInsertColumns(insertDraft)

      const positionResult = await client.query<{ next: string }>(
        `SELECT COALESCE(MAX(position), -1) + 1 AS next
         FROM meal_plan_entries
         WHERE date = $1::date AND slot = $2`,
        [draft.date, draft.slot],
      )
      const position = Number(positionResult.rows[0]?.next ?? '0')
      await client.query(
        `INSERT INTO meal_plan_entries (
           id, date, slot, kind, role, recipe_id, product_id, quantity, unit, position
         )
         VALUES ($1, $2::date, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          id,
          draft.date,
          draft.slot,
          columns.kind,
          columns.role,
          columns.recipeId,
          columns.productId,
          columns.quantity,
          columns.unit,
          position,
        ],
      )
      const loaded = await client.query<MealPlanEntryRow>(
        `${ENTRY_SELECT}
         WHERE e.id = $1`,
        [id],
      )
      await client.query('COMMIT')
      const row = loaded.rows[0]
      if (!row) {
        throw new Error('Не удалось сохранить запись плана')
      }
      return mapEntryRow(row)
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }

  async move(id: string, draft: MealPlanMoveDraft): Promise<MealPlanEntry | null> {
    const client = await this.database.pool.connect()
    try {
      await client.query('BEGIN')
      const existing = await this.loadEntry(client, id)
      if (!existing) {
        await client.query('ROLLBACK')
        return null
      }

      const sourceDate = existing.date
      const sourceSlot = existing.slot
      const lockKeys = [
        ...new Set([`${sourceDate}|${sourceSlot}`, `${draft.date}|${draft.slot}`]),
      ].sort()
      for (const key of lockKeys) {
        const [date, slot] = key.split('|') as [string, string]
        await client.query(`SELECT pg_advisory_xact_lock(hashtext($1 || '|' || $2))`, [date, slot])
      }

      const sourceIds = await this.listSlotIds(client, sourceDate, sourceSlot)
      const sameSlot = sourceDate === draft.date && sourceSlot === draft.slot
      const targetIds = sameSlot
        ? sourceIds.filter((entryId) => entryId !== id)
        : (await this.listSlotIds(client, draft.date, draft.slot)).filter(
            (entryId) => entryId !== id,
          )
      const sourceWithout = sourceIds.filter((entryId) => entryId !== id)

      const insertAt =
        draft.position === undefined
          ? targetIds.length
          : Math.min(Math.max(0, draft.position), targetIds.length)
      targetIds.splice(insertAt, 0, id)

      await client.query(`UPDATE meal_plan_entries SET position = $1 WHERE id = $2`, [
        -1_000_000,
        id,
      ])
      if (!sameSlot) {
        await this.writeSlotOrder(client, sourceDate, sourceSlot, sourceWithout)
      }
      await this.writeSlotOrder(client, draft.date, draft.slot, targetIds)

      const loaded = await this.loadEntry(client, id)
      await client.query('COMMIT')
      return loaded
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }

  async updateEntry(id: string, patch: MealPlanEntryPatch): Promise<MealPlanEntry | null> {
    const existing = await this.findById(id)
    if (!existing || existing.kind !== 'product') {
      return null
    }

    const role = patch.role ?? existing.role
    const quantity = patch.quantity ?? existing.quantity
    const result = await this.database.pool.query(
      `UPDATE meal_plan_entries
       SET role = $1, quantity = $2
       WHERE id = $3 AND kind = 'product'`,
      [role, quantity, id],
    )
    if ((result.rowCount ?? 0) === 0) {
      return null
    }
    return this.findById(id)
  }

  async remove(id: string): Promise<boolean> {
    const result = await this.database.pool.query(`DELETE FROM meal_plan_entries WHERE id = $1`, [
      id,
    ])
    return (result.rowCount ?? 0) > 0
  }

  async recipeExists(recipeId: string): Promise<boolean> {
    const result = await this.database.pool.query<{ exists: boolean }>(
      `SELECT EXISTS(SELECT 1 FROM recipes WHERE id = $1) AS exists`,
      [recipeId],
    )
    return Boolean(result.rows[0]?.exists)
  }

  async productExists(productId: string): Promise<boolean> {
    const result = await this.database.pool.query<{ exists: boolean }>(
      `SELECT EXISTS(SELECT 1 FROM products WHERE id = $1) AS exists`,
      [productId],
    )
    return Boolean(result.rows[0]?.exists)
  }

  private async slotHasMain(client: PoolClient, date: string, slot: MealSlot): Promise<boolean> {
    const result = await client.query<{ exists: boolean }>(
      `SELECT EXISTS(
         SELECT 1 FROM meal_plan_entries
         WHERE date = $1::date AND slot = $2 AND role = 'main'
       ) AS exists`,
      [date, slot],
    )
    return Boolean(result.rows[0]?.exists)
  }

  private async loadEntry(client: PoolClient, id: string): Promise<MealPlanEntry | null> {
    const result = await client.query<MealPlanEntryRow>(
      `${ENTRY_SELECT}
       WHERE e.id = $1`,
      [id],
    )
    const row = result.rows[0]
    return row ? mapEntryRow(row) : null
  }

  private async listSlotIds(client: PoolClient, date: string, slot: MealSlot): Promise<string[]> {
    const result = await client.query<SlotRow>(
      `SELECT id, position
       FROM meal_plan_entries
       WHERE date = $1::date AND slot = $2
       ORDER BY position ASC`,
      [date, slot],
    )
    return result.rows.map((row) => row.id)
  }

  private async writeSlotOrder(
    client: PoolClient,
    date: string,
    slot: MealSlot,
    orderedIds: string[],
  ): Promise<void> {
    for (let index = 0; index < orderedIds.length; index += 1) {
      await client.query(
        `UPDATE meal_plan_entries
         SET position = $1
         WHERE id = $2`,
        [-(index + 1), orderedIds[index]],
      )
    }
    for (let index = 0; index < orderedIds.length; index += 1) {
      await client.query(
        `UPDATE meal_plan_entries
         SET date = $1::date, slot = $2, position = $3
         WHERE id = $4`,
        [date, slot, index, orderedIds[index]],
      )
    }
  }
}
