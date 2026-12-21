import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ApiError } from '../common/api-error'
import type { MealPlanEntry, MealPlanEntryDraft, MealPlanEntryPatch } from './meal-plan'
import { defaultMainServing, nextMainServing, servingFromEntry } from './meal-plan-serving'
import type { MealPlanStore } from './meal-plan-store'
import { MealPlanService } from './meal-plan.service'
import { isProductEntryDraft, withResolvedProductRole } from './meal-plan'

class MemoryMealPlanStore implements MealPlanStore {
  readonly entries = new Map<string, MealPlanEntry>()
  readonly recipeServingsById = new Map<string, number>([['recipe-1', 4]])
  readonly products = new Set(['product-1'])
  readonly members = new Set(['member-1'])

  async listByRange(): Promise<MealPlanEntry[]> {
    return [...this.entries.values()]
  }

  async findById(id: string): Promise<MealPlanEntry | null> {
    return this.entries.get(id) ?? null
  }

  async insert(draft: MealPlanEntryDraft, id: string): Promise<MealPlanEntry> {
    if (isProductEntryDraft(draft)) {
      const resolved = withResolvedProductRole(draft, false)
      const entry: MealPlanEntry =
        resolved.role === 'side'
          ? {
              id,
              date: draft.date,
              slot: draft.slot,
              position: 0,
              kind: 'product',
              role: 'side',
              product: { id: draft.productId, name: 'Хлеб', defaultUnit: 'шт' },
              quantity: draft.quantity,
            }
          : {
              id,
              date: draft.date,
              slot: draft.slot,
              position: 0,
              kind: 'product',
              role: 'main',
              product: { id: draft.productId, name: 'Хлеб', defaultUnit: 'шт' },
              quantity: draft.quantity,
              ...defaultMainServing(1),
            }
      this.entries.set(id, entry)
      return entry
    }

    const entry: MealPlanEntry = {
      id,
      date: draft.date,
      slot: draft.slot,
      position: 0,
      kind: 'recipe',
      role: 'main',
      recipe: { id: draft.recipeId, title: 'Борщ', minutes: 40 },
      ...defaultMainServing(this.recipeServingsById.get(draft.recipeId) ?? 1),
    }
    this.entries.set(id, entry)
    return entry
  }

  async move(): Promise<MealPlanEntry | null> {
    return null
  }

  async updateEntry(id: string, patch: MealPlanEntryPatch): Promise<MealPlanEntry | null> {
    const existing = this.entries.get(id)
    if (!existing) return null
    const role = existing.kind === 'product' ? (patch.role ?? existing.role) : 'main'
    if (existing.kind === 'product' && role === 'side') {
      const next: MealPlanEntry = {
        id: existing.id,
        date: existing.date,
        slot: existing.slot,
        position: existing.position,
        kind: 'product',
        role: 'side',
        product: existing.product,
        quantity: patch.quantity ?? existing.quantity,
      }
      this.entries.set(id, next)
      return next
    }

    const fallback =
      existing.kind === 'recipe' ? (this.recipeServingsById.get(existing.recipe.id) ?? 1) : 1
    const serving = nextMainServing(
      existing.role === 'main' ? servingFromEntry(existing) : null,
      patch,
      fallback,
    )
    const next: MealPlanEntry =
      existing.kind === 'recipe'
        ? { ...existing, ...serving }
        : {
            id: existing.id,
            date: existing.date,
            slot: existing.slot,
            position: existing.position,
            kind: 'product',
            role: 'main',
            product: existing.product,
            quantity: patch.quantity ?? existing.quantity,
            ...serving,
          }
    this.entries.set(id, next)
    return next
  }

  async remove(id: string): Promise<boolean> {
    return this.entries.delete(id)
  }

  async recipeExists(recipeId: string): Promise<boolean> {
    return this.recipeServingsById.has(recipeId)
  }

  async productExists(productId: string): Promise<boolean> {
    return this.products.has(productId)
  }

  async recipeServings(recipeId: string): Promise<number | null> {
    return this.recipeServingsById.get(recipeId) ?? null
  }

  async familyMembersExist(ids: string[]): Promise<boolean> {
    return ids.every((id) => this.members.has(id))
  }
}

function futureDate(): string {
  const date = new Date()
  date.setDate(date.getDate() + 2)
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

describe('MealPlanService serving mode', () => {
  it('creates a recipe main in portions from recipe servings', async () => {
    const store = new MemoryMealPlanStore()
    const service = new MealPlanService(store)
    const created = await service.create({
      date: futureDate(),
      slot: 'lunch',
      recipeId: 'recipe-1',
    })
    assert.equal(created.role, 'main')
    assert.equal(created.servingMode, 'portions')
    assert.equal(created.portions, 4)
  })

  it('rejects eaters that are not family members and serving fields on a side', async () => {
    const store = new MemoryMealPlanStore()
    const service = new MealPlanService(store)
    const created = await service.create({
      date: futureDate(),
      slot: 'lunch',
      recipeId: 'recipe-1',
    })

    await assert.rejects(
      () =>
        service.patch(created.id, {
          servingMode: 'eaters',
          eaterMemberIds: ['missing'],
        }),
      (error: unknown) => error instanceof ApiError && error.message === 'Член семьи не найден',
    )

    const side = await service.create({
      date: futureDate(),
      slot: 'dinner',
      kind: 'product',
      productId: 'product-1',
      quantity: 1,
      role: 'side',
    })
    await assert.rejects(
      () => service.patch(side.id, { servingMode: 'portions', portions: 2 }),
      (error: unknown) =>
        error instanceof ApiError &&
        error.message === 'Режим порций или едоков задаётся только у основного блюда',
    )
  })

  it('clears serving mode on main to side and restores portions on side to main', async () => {
    const store = new MemoryMealPlanStore()
    const service = new MealPlanService(store)
    const created = await service.create({
      date: futureDate(),
      slot: 'lunch',
      kind: 'product',
      productId: 'product-1',
      quantity: 2,
      role: 'main',
    })
    assert.equal(created.role, 'main')
    if (created.role === 'main') {
      assert.equal(created.servingMode, 'portions')
      assert.equal(created.portions, 1)
    }

    const asSide = await service.patch(created.id, { role: 'side' })
    assert.equal(asSide.role, 'side')
    assert.equal('servingMode' in asSide, false)

    const asMain = await service.patch(created.id, { role: 'main' })
    assert.equal(asMain.role, 'main')
    if (asMain.role === 'main') {
      assert.equal(asMain.servingMode, 'portions')
      assert.equal(asMain.portions, 1)
    }
  })

  it('stores eaters for an existing family member', async () => {
    const store = new MemoryMealPlanStore()
    const service = new MealPlanService(store)
    const created = await service.create({
      date: futureDate(),
      slot: 'lunch',
      recipeId: 'recipe-1',
    })
    const updated = await service.patch(created.id, {
      servingMode: 'eaters',
      eaterMemberIds: ['member-1'],
    })
    assert.equal(updated.role, 'main')
    if (updated.role === 'main') {
      assert.equal(updated.servingMode, 'eaters')
      assert.deepEqual(updated.eaterMemberIds, ['member-1'])
    }
  })
})
