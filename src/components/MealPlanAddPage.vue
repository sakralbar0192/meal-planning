<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppFrame from '../layout/AppFrame.vue'
import {
  canEditPlanSlot,
  defaultProductQuantity,
  entryForProductInSlot,
  entryForRecipeInSlot,
  isMealSlot,
  MEAL_SLOT_LABELS,
  parseIsoDate,
  productPickMeta,
  type MealSlot,
} from '../meal-plan/meal-plan.ts'
import {
  addMealPlanEntry,
  loadMealPlan,
  mealPlanState,
  removeMealPlanEntry,
  setSelectedDate,
} from '../meal-plan/meal-plan-collection.ts'
import { loadProducts, productCollection } from '../products/product-collection.ts'
import { loadRecipes, recipeCollection } from '../recipes/recipe-collection.ts'
import { recipeMeta } from '../recipes/recipe-list.ts'
import UiButton from './ui/UiButton.vue'
import UiKindTabs, { type KindTab } from './ui/UiKindTabs.vue'
import UiPlanPickRow from './ui/UiPlanPickRow.vue'
import UiSearch from './ui/UiSearch.vue'
import UiTextButton from './ui/UiTextButton.vue'

const route = useRoute()
const router = useRouter()
const query = ref('')
const kind = ref<KindTab>('recipe')
const busyId = ref('')
const localError = ref('')

const PLAN_PAGE_SIZE = 100

const date = computed(() => {
  const raw = typeof route.query.date === 'string' ? route.query.date : ''
  return parseIsoDate(raw) ? raw : mealPlanState.selectedDate
})

const slot = computed<MealSlot>(() => {
  const raw = typeof route.query.slot === 'string' ? route.query.slot : ''
  return isMealSlot(raw) ? raw : 'breakfast'
})

const heading = computed(() => {
  const parsed = parseIsoDate(date.value)
  const weekday = parsed ? new Intl.DateTimeFormat('ru-RU', { weekday: 'long' }).format(parsed) : ''
  const label = weekday ? `${weekday[0]!.toUpperCase()}${weekday.slice(1)}` : ''
  return label ? `${label} · ${MEAL_SLOT_LABELS[slot.value]}` : MEAL_SLOT_LABELS[slot.value]
})

const now = ref(new Date())
const editable = computed(() => canEditPlanSlot(date.value, slot.value, now.value))

const recipesSynced = computed(
  () => recipeCollection.q === query.value && recipeCollection.pageSize === PLAN_PAGE_SIZE,
)

const productsSynced = computed(
  () =>
    productCollection.q === query.value &&
    productCollection.pageSize === PLAN_PAGE_SIZE &&
    productCollection.scope === 'all',
)

const showRecipeLoading = computed(
  () => kind.value === 'recipe' && recipeCollection.loading && !recipesSynced.value,
)

const showProductLoading = computed(
  () => kind.value === 'product' && productCollection.loading && !productsSynced.value,
)

const showRecipeEmpty = computed(
  () =>
    kind.value === 'recipe' &&
    recipesSynced.value &&
    !recipeCollection.loading &&
    !recipeCollection.error &&
    recipeCollection.items.length === 0,
)

const showProductEmpty = computed(
  () =>
    kind.value === 'product' &&
    productsSynced.value &&
    !productCollection.loading &&
    !productCollection.error &&
    productCollection.items.length === 0,
)

const searchPlaceholder = computed(() =>
  kind.value === 'recipe' ? 'Поиск рецептов…' : 'Поиск продуктов…',
)

const listError = computed(() => {
  if (localError.value) return localError.value
  if (mealPlanState.error) return mealPlanState.error
  return kind.value === 'recipe' ? recipeCollection.error : productCollection.error
})

let clockId = 0

onMounted(() => {
  const kindQuery = route.query.kind
  if (kindQuery === 'product') kind.value = 'product'
  setSelectedDate(date.value)
  void loadMealPlan().catch(() => undefined)
  void loadCurrentList('')
  clockId = window.setInterval(() => {
    now.value = new Date()
  }, 30_000)
})

onUnmounted(() => {
  window.clearInterval(clockId)
})

watch(query, (value) => {
  void loadCurrentList(value)
})

watch(kind, () => {
  query.value = ''
  void loadCurrentList('')
})

function loadCurrentList(q: string) {
  if (kind.value === 'recipe') {
    return loadRecipes({ q, page: 1, pageSize: PLAN_PAGE_SIZE }).catch(() => undefined)
  }
  return loadProducts({ q, scope: 'all', page: 1, pageSize: PLAN_PAGE_SIZE }).catch(() => undefined)
}

function recipeAction(recipeId: string): 'add' | 'remove' {
  return entryForRecipeInSlot(mealPlanState.entries, date.value, slot.value, recipeId)
    ? 'remove'
    : 'add'
}

function productAction(productId: string): 'add' | 'remove' {
  return entryForProductInSlot(mealPlanState.entries, date.value, slot.value, productId)
    ? 'remove'
    : 'add'
}

function productMeta(productId: string, unit: 'г' | 'мл' | 'шт'): string {
  const existing = entryForProductInSlot(mealPlanState.entries, date.value, slot.value, productId)
  if (existing) {
    return productPickMeta(
      existing.quantity,
      existing.unit ?? existing.product.defaultUnit,
      existing.role,
    )
  }
  return productPickMeta(defaultProductQuantity(unit), unit)
}

async function onPickRecipe(recipeId: string) {
  if (busyId.value || !editable.value) return
  const existing = entryForRecipeInSlot(mealPlanState.entries, date.value, slot.value, recipeId)
  busyId.value = recipeId
  localError.value = ''
  try {
    if (existing) await removeMealPlanEntry(existing.id)
    else await addMealPlanEntry({ date: date.value, slot: slot.value, recipeId })
  } catch (error) {
    localError.value = error instanceof Error ? error.message : 'Не удалось изменить план'
  } finally {
    busyId.value = ''
  }
}

async function onPickProduct(productId: string, unit: 'г' | 'мл' | 'шт') {
  if (busyId.value || !editable.value) return
  const existing = entryForProductInSlot(mealPlanState.entries, date.value, slot.value, productId)
  busyId.value = productId
  localError.value = ''
  try {
    if (existing) await removeMealPlanEntry(existing.id)
    else {
      await addMealPlanEntry({
        date: date.value,
        slot: slot.value,
        kind: 'product',
        productId,
        quantity: defaultProductQuantity(unit),
        unit,
      })
    }
  } catch (error) {
    localError.value = error instanceof Error ? error.message : 'Не удалось изменить план'
  } finally {
    busyId.value = ''
  }
}

function openCreateProduct() {
  void router.push({
    path: '/plan/products/new',
    query: { date: date.value, slot: slot.value, from: 'add' },
  })
}

function done() {
  void router.push('/plan')
}
</script>

<template>
  <AppFrame title="Добавить блюда" nav-active="plan" :show-tab-bar="false">
    <template #header>
      <div class="meal-plan-add__bar">
        <button class="meal-plan-add__back" type="button" @click="done">‹ План</button>
        <h1 class="meal-plan-add__title">{{ heading }}</h1>
      </div>
    </template>
    <template #default>
      <div class="meal-plan-add">
        <p v-if="!editable" class="meal-plan-add__status">Прошедший день только для просмотра</p>
        <UiKindTabs v-model="kind" />
        <UiSearch v-model="query" :placeholder="searchPlaceholder" />
        <UiTextButton
          v-if="kind === 'product' && editable"
          class="meal-plan-add__create"
          @click="openCreateProduct"
        >
          + Создать свой продукт
        </UiTextButton>
        <p v-if="listError" class="meal-plan-add__error">{{ listError }}</p>
        <p v-if="showRecipeLoading || showProductLoading" class="meal-plan-add__status">
          Загрузка…
        </p>
        <p v-else-if="showRecipeEmpty || showProductEmpty" class="meal-plan-add__status">
          Ничего не найдено
        </p>
        <ul v-else-if="kind === 'recipe' && recipesSynced" class="meal-plan-add__list">
          <li v-for="recipe in recipeCollection.items" :key="recipe.id">
            <UiPlanPickRow
              :title="recipe.title"
              :meta="recipeMeta(recipe)"
              :action="recipeAction(recipe.id)"
              :disabled="!editable || busyId === recipe.id || mealPlanState.mutating"
              @action="onPickRecipe(recipe.id)"
            />
          </li>
        </ul>
        <ul v-else-if="kind === 'product' && productsSynced" class="meal-plan-add__list">
          <li v-for="product in productCollection.items" :key="product.id">
            <UiPlanPickRow
              :title="product.name"
              :meta="productMeta(product.id, product.defaultUnit)"
              :action="productAction(product.id)"
              :disabled="!editable || busyId === product.id || mealPlanState.mutating"
              @action="onPickProduct(product.id, product.defaultUnit)"
            />
          </li>
        </ul>
        <UiButton class="meal-plan-add__done" @click="done">Готово</UiButton>
      </div>
    </template>
  </AppFrame>
</template>

<style scoped>
.meal-plan-add__bar {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-24) var(--space-20) var(--space-16);
}

.meal-plan-add__back {
  align-self: flex-start;
  border: none;
  background: transparent;
  padding: 0;
  font-size: var(--text-body-size);
  font-weight: var(--text-body-weight);
  color: var(--editor-text-accent);
  cursor: pointer;
}

.meal-plan-add__title {
  margin: 0;
  font-size: var(--text-display-size);
  font-weight: var(--text-display-weight);
  line-height: var(--text-display-line);
  color: var(--editor-text-primary);
}

.meal-plan-add {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
}

.meal-plan-add__create {
  align-self: flex-start;
}

.meal-plan-add__status,
.meal-plan-add__error {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
}

.meal-plan-add__error {
  color: var(--editor-text-danger);
}

.meal-plan-add__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
}

.meal-plan-add__done {
  width: 100%;
  margin-top: var(--space-4);
}
</style>
