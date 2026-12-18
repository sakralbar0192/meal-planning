<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  defaultProductQuantity,
  entryForProductInSlot,
  entryForRecipeInSlot,
  productPickMeta,
  type MealPlanEntry,
  type MealSlot,
  type ProductUnit,
} from '../meal-plan/meal-plan.ts'
import { addMealPlanEntry, removeMealPlanEntry } from '../meal-plan/meal-plan-collection.ts'
import { loadProducts, productCollection } from '../products/product-collection.ts'
import { loadRecipes, recipeCollection } from '../recipes/recipe-collection.ts'
import { recipeMeta } from '../recipes/recipe-list.ts'
import UiKindTabs, { type KindTab } from './ui/UiKindTabs.vue'
import UiPlanPickRow from './ui/UiPlanPickRow.vue'
import UiSearch from './ui/UiSearch.vue'
import UiTextButton from './ui/UiTextButton.vue'

const props = defineProps<{
  selectedDate: string
  selectedSlot: MealSlot
  selectedEditable: boolean
  entries: MealPlanEntry[]
  mutating: boolean
  dragRecipeId: string
  dragProductId: string
}>()

const emit = defineEmits<{
  'recipe-dragstart': [event: DragEvent, recipeId: string, title: string]
  'recipe-dragend': []
  'product-dragstart': [event: DragEvent, productId: string, title: string]
  'product-dragend': []
}>()

/** Owned by page so tab/search survive month↔week unmount of this SFC. */
const panelKind = defineModel<KindTab>('kind', { required: true })
const panelQuery = defineModel<string>('query', { required: true })

const router = useRouter()
const busyItemId = ref('')

const PLAN_PAGE_SIZE = 100

const recipesSynced = computed(
  () => recipeCollection.q === panelQuery.value && recipeCollection.pageSize === PLAN_PAGE_SIZE,
)

const productsSynced = computed(
  () =>
    productCollection.q === panelQuery.value &&
    productCollection.pageSize === PLAN_PAGE_SIZE &&
    productCollection.scope === 'all',
)

const showRecipeLoading = computed(
  () => panelKind.value === 'recipe' && recipeCollection.loading && !recipesSynced.value,
)

const showProductLoading = computed(
  () => panelKind.value === 'product' && productCollection.loading && !productsSynced.value,
)

const showRecipeEmpty = computed(
  () =>
    panelKind.value === 'recipe' &&
    recipesSynced.value &&
    !recipeCollection.loading &&
    !recipeCollection.error &&
    recipeCollection.items.length === 0,
)

const showProductEmpty = computed(
  () =>
    panelKind.value === 'product' &&
    productsSynced.value &&
    !productCollection.loading &&
    !productCollection.error &&
    productCollection.items.length === 0,
)

const searchPlaceholder = computed(() =>
  panelKind.value === 'recipe' ? 'Поиск рецептов…' : 'Поиск продуктов…',
)

const panelError = computed(() =>
  panelKind.value === 'recipe' ? recipeCollection.error : productCollection.error,
)

onMounted(() => {
  void loadPanelList(panelQuery.value)
})

watch(panelQuery, (value) => {
  void loadPanelList(value)
})

watch(panelKind, () => {
  panelQuery.value = ''
  void loadPanelList('')
})

function loadPanelList(q: string) {
  if (panelKind.value === 'recipe') {
    return loadRecipes({ q, page: 1, pageSize: PLAN_PAGE_SIZE }).catch(() => undefined)
  }
  return loadProducts({ q, scope: 'all', page: 1, pageSize: PLAN_PAGE_SIZE }).catch(() => undefined)
}

function recipeAction(recipeId: string): 'add' | 'remove' {
  return entryForRecipeInSlot(props.entries, props.selectedDate, props.selectedSlot, recipeId)
    ? 'remove'
    : 'add'
}

function productAction(productId: string): 'add' | 'remove' {
  return entryForProductInSlot(props.entries, props.selectedDate, props.selectedSlot, productId)
    ? 'remove'
    : 'add'
}

function productMeta(productId: string, unit: ProductUnit): string {
  const existing = entryForProductInSlot(
    props.entries,
    props.selectedDate,
    props.selectedSlot,
    productId,
  )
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
  if (props.mutating || busyItemId.value || !props.selectedEditable) return
  const existing = entryForRecipeInSlot(
    props.entries,
    props.selectedDate,
    props.selectedSlot,
    recipeId,
  )
  busyItemId.value = recipeId
  try {
    if (existing) await removeMealPlanEntry(existing.id)
    else {
      await addMealPlanEntry({
        date: props.selectedDate,
        slot: props.selectedSlot,
        recipeId,
      })
    }
  } catch {
    /* error in state */
  } finally {
    busyItemId.value = ''
  }
}

async function onPickProduct(productId: string, unit: ProductUnit) {
  if (props.mutating || busyItemId.value || !props.selectedEditable) return
  const existing = entryForProductInSlot(
    props.entries,
    props.selectedDate,
    props.selectedSlot,
    productId,
  )
  busyItemId.value = productId
  try {
    if (existing) await removeMealPlanEntry(existing.id)
    else {
      await addMealPlanEntry({
        date: props.selectedDate,
        slot: props.selectedSlot,
        kind: 'product',
        productId,
        quantity: defaultProductQuantity(unit),
        unit,
      })
    }
  } catch {
    /* error in state */
  } finally {
    busyItemId.value = ''
  }
}

function openCreateProduct() {
  void router.push({
    path: '/plan/products/new',
    query: { date: props.selectedDate, slot: props.selectedSlot, from: 'plan' },
  })
}

function onRecipeRowDragStart(event: DragEvent, recipeId: string, title: string) {
  if (recipeAction(recipeId) !== 'add') {
    event.preventDefault()
    return
  }
  emit('recipe-dragstart', event, recipeId, title)
}

function onProductRowDragStart(event: DragEvent, productId: string, title: string) {
  if (productAction(productId) !== 'add') {
    event.preventDefault()
    return
  }
  emit('product-dragstart', event, productId, title)
}
</script>

<template>
  <aside class="meal-plan__panel">
    <h2 class="meal-plan__panel-title">Добавить в слот</h2>
    <p v-if="!selectedEditable" class="meal-plan__status">Прошедший день только для просмотра</p>
    <UiKindTabs v-model="panelKind" />
    <UiSearch v-model="panelQuery" :placeholder="searchPlaceholder" />
    <p v-if="panelError" class="meal-plan__error">{{ panelError }}</p>
    <p v-if="showRecipeLoading || showProductLoading" class="meal-plan__status">Загрузка…</p>
    <p v-else-if="showRecipeEmpty || showProductEmpty" class="meal-plan__status">
      Ничего не найдено
    </p>
    <ul v-else-if="panelKind === 'recipe' && recipesSynced" class="meal-plan__recipe-list">
      <li v-for="recipe in recipeCollection.items" :key="recipe.id">
        <UiPlanPickRow
          :title="recipe.title"
          :meta="recipeMeta(recipe)"
          :action="recipeAction(recipe.id)"
          :disabled="!selectedEditable || mutating || busyItemId === recipe.id"
          :draggable="selectedEditable"
          :dragging="dragRecipeId === recipe.id"
          @action="onPickRecipe(recipe.id)"
          @dragstart="onRecipeRowDragStart($event, recipe.id, recipe.title)"
          @dragend="emit('recipe-dragend')"
        />
      </li>
    </ul>
    <ul v-else-if="panelKind === 'product' && productsSynced" class="meal-plan__recipe-list">
      <li v-for="product in productCollection.items" :key="product.id">
        <UiPlanPickRow
          :title="product.name"
          :meta="productMeta(product.id, product.defaultUnit)"
          :action="productAction(product.id)"
          :disabled="!selectedEditable || mutating || busyItemId === product.id"
          :draggable="selectedEditable"
          :dragging="dragProductId === product.id"
          @action="onPickProduct(product.id, product.defaultUnit)"
          @dragstart="onProductRowDragStart($event, product.id, product.name)"
          @dragend="emit('product-dragend')"
        />
      </li>
    </ul>
    <p v-if="panelKind === 'recipe'" class="meal-plan__panel-meta">
      Рецепт или продукт · перетащите в слот
    </p>
    <p v-else-if="panelKind === 'product'" class="meal-plan__panel-meta">
      Продукт · укажите количество при добавлении
    </p>
    <UiTextButton
      v-if="panelKind === 'product' && selectedEditable"
      class="meal-plan__create"
      @click="openCreateProduct"
    >
      + Создать свой продукт
    </UiTextButton>
  </aside>
</template>

<style scoped>
.meal-plan__status,
.meal-plan__error,
.meal-plan__panel-meta {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
}

.meal-plan__create {
  align-self: flex-start;
}

.meal-plan__error {
  color: var(--editor-text-danger);
}

.meal-plan__panel-title {
  margin: 0;
  font-size: var(--text-body-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-body-line);
  color: var(--editor-text-primary);
}

.meal-plan__panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
  width: 260px;
  flex-shrink: 0;
  padding: var(--space-16);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
}

.meal-plan__recipe-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  overflow: auto;
  max-height: 28rem;
}
</style>
