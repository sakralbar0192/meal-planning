import { Injectable, OnModuleInit } from '@nestjs/common'
import { Database } from '../db/database'
import { normalizeIngredientName } from '../recipes/recipe-amount'
import { NUTRITION_REFERENCE_SEED } from './nutrition-reference-seed'

@Injectable()
export class NutritionReferenceStore implements OnModuleInit {
  constructor(private readonly database: Database) {}

  async onModuleInit(): Promise<void> {
    for (const entry of NUTRITION_REFERENCE_SEED) {
      await this.database.pool.query(
        `INSERT INTO nutrition_reference
           (name_normalized, display_name, kcal, protein, fat, carbs)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (name_normalized) DO NOTHING`,
        [
          normalizeIngredientName(entry.name),
          entry.name,
          entry.macros.kcal,
          entry.macros.protein,
          entry.macros.fat,
          entry.macros.carbs,
        ],
      )
    }
  }
}
