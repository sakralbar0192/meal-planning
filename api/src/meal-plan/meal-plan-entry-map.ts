import {
  isMealSlot,
  isProductEntryDraft,
  isProductUnit,
  type MealPlanEntry,
  type MealPlanEntryDraft,
  type MealPlanEntryKind,
  type MealPlanEntryRole,
  type ProductUnit,
} from './meal-plan'

export type MealPlanEntryRow = {
  id: string
  date: string
  slot: string
  position: number
  kind: string
  role: string
  recipe_id: string | null
  recipe_title: string | null
  recipe_minutes: number | null
  product_id: string | null
  product_name: string | null
  product_default_unit: string | null
  quantity: string | number | null
  unit: string | null
}

export type MealPlanEntryInsertColumns = {
  kind: MealPlanEntryKind
  role: MealPlanEntryRole
  recipeId: string | null
  productId: string | null
  quantity: number | null
  unit: ProductUnit | null
}

export function buildInsertColumns(draft: MealPlanEntryDraft): MealPlanEntryInsertColumns {
  if (isProductEntryDraft(draft)) {
    if (!(draft.quantity > 0) || !Number.isFinite(draft.quantity)) {
      throw new Error('Количество продукта должно быть положительным числом')
    }
    if (draft.role !== 'main' && draft.role !== 'side') {
      throw new Error('Укажите роль продукта: main или side')
    }
    return {
      kind: 'product',
      role: draft.role,
      recipeId: null,
      productId: draft.productId,
      quantity: draft.quantity,
      unit: draft.unit ?? null,
    }
  }

  return {
    kind: 'recipe',
    role: 'main',
    recipeId: draft.recipeId,
    productId: null,
    quantity: null,
    unit: null,
  }
}

export function mapEntryRow(row: MealPlanEntryRow): MealPlanEntry {
  if (!isMealSlot(row.slot)) {
    throw new Error(`Неизвестный слот в БД: ${row.slot}`)
  }

  if (row.kind === 'recipe') {
    if (
      row.role !== 'main' ||
      !row.recipe_id ||
      row.recipe_title === null ||
      row.recipe_minutes === null
    ) {
      throw new Error(`Некорректная recipe-entry ${row.id}`)
    }
    return {
      id: row.id,
      date: row.date,
      slot: row.slot,
      position: row.position,
      kind: 'recipe',
      role: 'main',
      recipe: {
        id: row.recipe_id,
        title: row.recipe_title,
        minutes: row.recipe_minutes,
      },
    }
  }

  if (row.kind === 'product') {
    if (
      (row.role !== 'main' && row.role !== 'side') ||
      !row.product_id ||
      row.product_name === null ||
      row.product_default_unit === null ||
      !isProductUnit(row.product_default_unit) ||
      row.quantity === null ||
      (row.unit !== null && !isProductUnit(row.unit))
    ) {
      throw new Error(`Некорректная product-entry ${row.id}`)
    }
    const quantity = typeof row.quantity === 'number' ? row.quantity : Number(row.quantity)
    if (!(quantity > 0) || !Number.isFinite(quantity)) {
      throw new Error(`Некорректное quantity у записи ${row.id}`)
    }
    return {
      id: row.id,
      date: row.date,
      slot: row.slot,
      position: row.position,
      kind: 'product',
      role: row.role,
      product: {
        id: row.product_id,
        name: row.product_name,
        defaultUnit: row.product_default_unit,
      },
      quantity,
      ...(row.unit ? { unit: row.unit } : {}),
    }
  }

  throw new Error(`Неизвестный kind записи плана: ${row.kind}`)
}
