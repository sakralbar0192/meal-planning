import { Inject, Injectable } from '@nestjs/common'
import type { Product } from '../products/product'
import type { Ingredient } from '../recipes/recipe'
import { hasAnyMacro, type NutritionMacros, type NutritionSource } from './nutrition'
import { NutritionAiService } from './nutrition-ai'
import { lookupNutritionReference } from './nutrition-reference-seed'

export type AutofillNutritionInput = {
  name: string
  kcal: number | null
  protein: number | null
  fat: number | null
  carbs: number | null
  nutritionSource: NutritionSource | null
}

export type AutofillNutritionResult = NutritionMacros & {
  nutritionSource: NutritionSource | null
}

@Injectable()
export class NutritionAutofillService {
  constructor(@Inject(NutritionAiService) private readonly ai: NutritionAiService) {}

  async fill(input: AutofillNutritionInput): Promise<AutofillNutritionResult> {
    const current: AutofillNutritionResult = {
      kcal: input.kcal,
      protein: input.protein,
      fat: input.fat,
      carbs: input.carbs,
      nutritionSource: input.nutritionSource,
    }

    if (input.nutritionSource === 'manual' || hasAnyMacro(current)) {
      return current
    }

    const reference = lookupNutritionReference(input.name)
    if (reference) {
      return { ...reference, nutritionSource: 'reference_ru' }
    }

    const estimated = await this.ai.estimatePer100g(input.name)
    if (estimated) {
      return { ...estimated, nutritionSource: 'ai' }
    }

    return current
  }

  async fillProduct(product: Product): Promise<Product> {
    const filled = await this.fill({
      name: product.name,
      kcal: product.kcal,
      protein: product.protein,
      fat: product.fat,
      carbs: product.carbs,
      nutritionSource: product.nutritionSource,
    })
    return {
      ...product,
      kcal: filled.kcal,
      protein: filled.protein,
      fat: filled.fat,
      carbs: filled.carbs,
      nutritionSource: filled.nutritionSource,
      nutritionBasis:
        product.nutritionBasis ?? (filled.nutritionSource ? 'per100g' : product.nutritionBasis),
    }
  }

  async fillIngredient(ingredient: Ingredient): Promise<Ingredient> {
    const filled = await this.fill({
      name: ingredient.name,
      kcal: ingredient.kcal ?? null,
      protein: ingredient.protein ?? null,
      fat: ingredient.fat ?? null,
      carbs: ingredient.carbs ?? null,
      nutritionSource: ingredient.nutritionSource ?? null,
    })
    return {
      ...ingredient,
      kcal: filled.kcal,
      protein: filled.protein,
      fat: filled.fat,
      carbs: filled.carbs,
      nutritionSource: filled.nutritionSource,
    }
  }
}
