import { Injectable } from '@nestjs/common'
import { Database } from '../db/database'
import {
  ACTIVITY_LEVELS,
  FAMILY_SEXES,
  type ActivityLevel,
  type FamilySex,
} from '../nutrition/family-norms-config'
import {
  copyFamilyMemberRecord,
  type FamilyMemberPatch,
  type FamilyMemberRecord,
} from './family-member'
import type { FamilyMembersStore } from './family-members-store'

const MEMBER_COLUMNS = `id, name, sex, to_char(birth_date, 'YYYY-MM-DD') AS birth_date, age_years,
  activity, height_cm, weight_kg, daily_kcal_override`

type FamilyMemberRow = {
  id: string
  name: string
  sex: string
  birth_date: string | null
  age_years: number | string | null
  activity: string
  height_cm: number | string | null
  weight_kg: number | string | null
  daily_kcal_override: number | string | null
}

@Injectable()
export class PgFamilyMembersStore implements FamilyMembersStore {
  constructor(private readonly database: Database) {}

  async list(): Promise<FamilyMemberRecord[]> {
    const result = await this.database.pool.query<FamilyMemberRow>(
      `SELECT ${MEMBER_COLUMNS}
       FROM family_members
       ORDER BY name ASC, id ASC`,
    )
    return result.rows.map((row) => this.toRecord(row))
  }

  async findById(id: string): Promise<FamilyMemberRecord | undefined> {
    const result = await this.database.pool.query<FamilyMemberRow>(
      `SELECT ${MEMBER_COLUMNS}
       FROM family_members
       WHERE id = $1`,
      [id],
    )
    const row = result.rows[0]
    return row ? this.toRecord(row) : undefined
  }

  async insert(record: FamilyMemberRecord): Promise<FamilyMemberRecord> {
    await this.database.pool.query(
      `INSERT INTO family_members (
         id, name, sex, birth_date, age_years, activity, height_cm, weight_kg, daily_kcal_override
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        record.id,
        record.name,
        record.sex,
        record.birthDate,
        record.ageYears,
        record.activity,
        record.heightCm,
        record.weightKg,
        record.dailyKcalOverride,
      ],
    )
    return copyFamilyMemberRecord(record)
  }

  async update(id: string, patch: FamilyMemberPatch): Promise<FamilyMemberRecord | undefined> {
    const sets: string[] = []
    const params: unknown[] = [id]
    if (patch.name !== undefined) {
      params.push(patch.name)
      sets.push(`name = $${params.length}`)
    }
    if (patch.sex !== undefined) {
      params.push(patch.sex)
      sets.push(`sex = $${params.length}`)
    }
    if (patch.birthDate !== undefined) {
      params.push(patch.birthDate)
      sets.push(`birth_date = $${params.length}`)
    }
    if (patch.ageYears !== undefined) {
      params.push(patch.ageYears)
      sets.push(`age_years = $${params.length}`)
    }
    if (patch.activity !== undefined) {
      params.push(patch.activity)
      sets.push(`activity = $${params.length}`)
    }
    if (patch.heightCm !== undefined) {
      params.push(patch.heightCm)
      sets.push(`height_cm = $${params.length}`)
    }
    if (patch.weightKg !== undefined) {
      params.push(patch.weightKg)
      sets.push(`weight_kg = $${params.length}`)
    }
    if (patch.dailyKcal !== undefined) {
      params.push(patch.dailyKcal)
      sets.push(`daily_kcal_override = $${params.length}`)
    }

    if (sets.length === 0) {
      return this.findById(id)
    }

    const result = await this.database.pool.query<FamilyMemberRow>(
      `UPDATE family_members
       SET ${sets.join(', ')}
       WHERE id = $1
       RETURNING ${MEMBER_COLUMNS}`,
      params,
    )
    const row = result.rows[0]
    return row ? this.toRecord(row) : undefined
  }

  async clearDailyOverride(id: string): Promise<FamilyMemberRecord | undefined> {
    const result = await this.database.pool.query<FamilyMemberRow>(
      `UPDATE family_members
       SET daily_kcal_override = NULL
       WHERE id = $1
       RETURNING ${MEMBER_COLUMNS}`,
      [id],
    )
    const row = result.rows[0]
    return row ? this.toRecord(row) : undefined
  }

  async remove(id: string): Promise<boolean> {
    const result = await this.database.pool.query(`DELETE FROM family_members WHERE id = $1`, [id])
    return (result.rowCount ?? 0) > 0
  }

  private toRecord(row: FamilyMemberRow): FamilyMemberRecord {
    if (
      !(FAMILY_SEXES as readonly string[]).includes(row.sex) ||
      !(ACTIVITY_LEVELS as readonly string[]).includes(row.activity)
    ) {
      throw new Error(`Некорректный член семьи ${row.id}`)
    }
    return {
      id: row.id,
      name: row.name,
      sex: row.sex as FamilySex,
      birthDate: row.birth_date,
      ageYears: parseOptionalNonNegative(row.age_years, 'age_years'),
      activity: row.activity as ActivityLevel,
      heightCm: parseOptionalPositive(row.height_cm, 'height_cm'),
      weightKg: parseOptionalPositive(row.weight_kg, 'weight_kg'),
      dailyKcalOverride: parseOptionalPositiveInteger(
        row.daily_kcal_override,
        'daily_kcal_override',
      ),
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

function parseOptionalPositiveInteger(value: number | string | null, field: string): number | null {
  if (value === null) return null
  const parsed = typeof value === 'number' ? value : Number(value)
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`Некорректный ${field}`)
  }
  return parsed
}
