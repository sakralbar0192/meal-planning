<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppFrame from '../layout/AppFrame.vue'
import {
  canEditPlanDate,
  datesWithEntries,
  defaultProductQuantity,
  entriesForDate,
  entriesForSlot,
  entryForProductInSlot,
  entryForRecipeInSlot,
  entryTitle,
  formatIsoDate,
  isMealSlot,
  isNoOpMealPlanMove,
  isPastDate,
  isProductEntry,
  isRecipeEntry,
  isWeekPrevDisabled,
  MEAL_SLOT_LABELS,
  MEAL_SLOTS,
  monthGrid,
  monthRange,
  monthTitle,
  parseIsoDate,
  planIsEmpty,
  productPickMeta,
  type MealSlot,
  type ProductUnit,
  WEEKDAY_LABELS,
  weekDates,
  weekRange,
  weekTitle,
} from '../meal-plan/meal-plan.ts'
import {
  addMealPlanEntry,
  goNextPeriod,
  goPrevPeriod,
  loadMealPlan,
  mealPlanState,
  moveMealPlanEntry,
  removeMealPlanEntry,
  setPlanView,
  setSelectedDate,
} from '../meal-plan/meal-plan-collection.ts'
import { loadProducts, productCollection } from '../products/product-collection.ts'
import { loadRecipes, recipeCollection } from '../recipes/recipe-collection.ts'
import { recipeMeta } from '../recipes/recipe-list.ts'
import UiDragGhost from './ui/UiDragGhost.vue'
import UiKindTabs, { type KindTab } from './ui/UiKindTabs.vue'
import UiPlanPickRow from './ui/UiPlanPickRow.vue'
import UiSearch from './ui/UiSearch.vue'
import UiTextButton from './ui/UiTextButton.vue'
import UiViewSwitch from './ui/UiViewSwitch.vue'
import UiWeekNav from './ui/UiWeekNav.vue'

const route = useRoute()
const router = useRouter()
const panelKind = ref<KindTab>(route.query.kind === 'product' ? 'product' : 'recipe')
const panelQuery = ref('')
const selectedSlot = ref<MealSlot>(
  typeof route.query.slot === 'string' && isMealSlot(route.query.slot)
    ? route.query.slot
    : 'breakfast',
)
const busyItemId = ref('')
const busyEntryId = ref('')
const dragRecipeId = ref('')
const dragProductId = ref('')
const dragEntryId = ref('')
const dragTitle = ref('')
const dragPos = ref({ x: 0, y: 0 })
const dropTargetKey = ref('')

const anchor = computed(() => parseIsoDate(mealPlanState.anchorDate) ?? new Date())
const periodLabel = computed(() =>
  mealPlanState.view === 'week' ? weekTitle(anchor.value) : monthTitle(anchor.value),
)
const weekDays = computed(() => weekDates(anchor.value))
const monthCells = computed(() => monthGrid(anchor.value))
const busyDates = computed(() => datesWithEntries(mealPlanState.entries))
const dayEntries = computed(() => entriesForDate(mealPlanState.entries, mealPlanState.selectedDate))
const weekEmpty = computed(() => planIsEmpty(mealPlanState.entries))
const selectedEditable = computed(() => canEditPlanDate(mealPlanState.selectedDate))
const weekPrevDisabled = computed(
  () =>
    mealPlanState.loading || (mealPlanState.view === 'week' && isWeekPrevDisabled(anchor.value)),
)

const PLAN_PAGE_SIZE = 100
const DRAG_MIME = 'application/x-meal-plan-recipe'
const PRODUCT_DRAG_MIME = 'application/x-meal-plan-product'
const ENTRY_DRAG_MIME = 'application/x-meal-plan-entry'

const isDragging = computed(() =>
  Boolean(dragRecipeId.value || dragProductId.value || dragEntryId.value),
)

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
  applyPlanReturnQuery()
  void loadMealPlan().catch(() => undefined)
  void loadPanelList('')
})

onUnmounted(() => {
  window.removeEventListener('dragover', onWindowDragOver)
})

watch(
  () => [route.query.kind, route.query.date, route.query.slot] as const,
  () => {
    applyPlanReturnQuery()
  },
)

function applyPlanReturnQuery() {
  if (route.query.kind === 'product') panelKind.value = 'product'
  const date = typeof route.query.date === 'string' ? route.query.date : ''
  if (parseIsoDate(date)) setSelectedDate(date)
  const slot = typeof route.query.slot === 'string' ? route.query.slot : ''
  if (isMealSlot(slot)) selectedSlot.value = slot
}

watch(
  () => {
    const date = parseIsoDate(mealPlanState.anchorDate) ?? new Date()
    const range = mealPlanState.view === 'week' ? weekRange(date) : monthRange(date)
    return `${mealPlanState.view}:${range.from}:${range.to}`
  },
  () => {
    void loadMealPlan().catch(() => undefined)
  },
)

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

function onViewChange(view: 'week' | 'month') {
  setPlanView(view)
}

function goShopping() {
  const date = parseIsoDate(mealPlanState.anchorDate) ?? new Date()
  const range = mealPlanState.view === 'week' ? weekRange(date) : monthRange(date)
  void router.push({
    path: '/shopping',
    query: {
      from: range.from,
      to: range.to,
      fromSlot: 'breakfast',
      toSlot: 'late',
    },
  })
}

function selectDay(isoDate: string) {
  setSelectedDate(isoDate)
  if (mealPlanState.view === 'month') setPlanView('week')
}

function openAdd(slot: MealSlot) {
  if (!selectedEditable.value) return
  selectedSlot.value = slot
  void router.push({
    path: '/plan/add',
    query: { date: mealPlanState.selectedDate, slot },
  })
}

function recipeAction(recipeId: string): 'add' | 'remove' {
  return entryForRecipeInSlot(
    mealPlanState.entries,
    mealPlanState.selectedDate,
    selectedSlot.value,
    recipeId,
  )
    ? 'remove'
    : 'add'
}

function productAction(productId: string): 'add' | 'remove' {
  return entryForProductInSlot(
    mealPlanState.entries,
    mealPlanState.selectedDate,
    selectedSlot.value,
    productId,
  )
    ? 'remove'
    : 'add'
}

function productMeta(productId: string, unit: ProductUnit): string {
  const existing = entryForProductInSlot(
    mealPlanState.entries,
    mealPlanState.selectedDate,
    selectedSlot.value,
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
  if (mealPlanState.mutating || busyItemId.value || !selectedEditable.value) return
  const existing = entryForRecipeInSlot(
    mealPlanState.entries,
    mealPlanState.selectedDate,
    selectedSlot.value,
    recipeId,
  )
  busyItemId.value = recipeId
  try {
    if (existing) await removeMealPlanEntry(existing.id)
    else {
      await addMealPlanEntry({
        date: mealPlanState.selectedDate,
        slot: selectedSlot.value,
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
  if (mealPlanState.mutating || busyItemId.value || !selectedEditable.value) return
  const existing = entryForProductInSlot(
    mealPlanState.entries,
    mealPlanState.selectedDate,
    selectedSlot.value,
    productId,
  )
  busyItemId.value = productId
  try {
    if (existing) await removeMealPlanEntry(existing.id)
    else {
      await addMealPlanEntry({
        date: mealPlanState.selectedDate,
        slot: selectedSlot.value,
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
    query: { date: mealPlanState.selectedDate, slot: selectedSlot.value, from: 'plan' },
  })
}

async function removeEntry(id: string, date: string) {
  if (mealPlanState.mutating || !canEditPlanDate(date)) return
  try {
    await removeMealPlanEntry(id)
  } catch {
    /* error in state */
  }
}

function dayNumber(isoDate: string): string {
  const date = parseIsoDate(isoDate)
  return date ? String(date.getDate()) : ''
}

function isSelected(isoDate: string): boolean {
  return isoDate === mealPlanState.selectedDate
}

function isToday(isoDate: string): boolean {
  return isoDate === formatIsoDate(new Date())
}

function selectDaySlot(isoDate: string, slot: MealSlot): void {
  selectDay(isoDate)
  selectedSlot.value = slot
}

function slotKey(date: string, slot: MealSlot): string {
  return `${date}:${slot}`
}

function onWindowDragOver(event: DragEvent) {
  if (!isDragging.value) return
  if (event.clientX === 0 && event.clientY === 0) return
  dragPos.value = { x: event.clientX, y: event.clientY }
}

function setBlankDragImage(event: DragEvent): void {
  const blank = document.createElement('div')
  blank.style.width = '1px'
  blank.style.height = '1px'
  blank.style.opacity = '0'
  document.body.appendChild(blank)
  event.dataTransfer?.setDragImage(blank, 0, 0)
  requestAnimationFrame(() => blank.remove())
}

function onRecipeDragStart(event: DragEvent, recipeId: string, title: string) {
  if (recipeAction(recipeId) !== 'add') {
    event.preventDefault()
    return
  }
  dragEntryId.value = ''
  dragProductId.value = ''
  dragRecipeId.value = recipeId
  dragTitle.value = title
  dropTargetKey.value = ''
  event.dataTransfer?.setData(DRAG_MIME, recipeId)
  event.dataTransfer?.setData('text/plain', recipeId)
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'copy'
  setBlankDragImage(event)
  window.addEventListener('dragover', onWindowDragOver)
}

function onProductDragStart(event: DragEvent, productId: string, title: string) {
  if (productAction(productId) !== 'add') {
    event.preventDefault()
    return
  }
  dragEntryId.value = ''
  dragRecipeId.value = ''
  dragProductId.value = productId
  dragTitle.value = title
  dropTargetKey.value = ''
  event.dataTransfer?.setData(PRODUCT_DRAG_MIME, productId)
  event.dataTransfer?.setData('text/plain', productId)
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'copy'
  setBlankDragImage(event)
  window.addEventListener('dragover', onWindowDragOver)
}

function onEntryDragStart(event: DragEvent, entryId: string, title: string, date: string): void {
  if (!canEditPlanDate(date) || mealPlanState.mutating) {
    event.preventDefault()
    return
  }
  dragRecipeId.value = ''
  dragProductId.value = ''
  dragEntryId.value = entryId
  dragTitle.value = title
  dropTargetKey.value = ''
  event.dataTransfer?.setData(ENTRY_DRAG_MIME, entryId)
  event.dataTransfer?.setData('text/plain', entryId)
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'
  setBlankDragImage(event)
  window.addEventListener('dragover', onWindowDragOver)
}

function clearDragState(): void {
  window.removeEventListener('dragover', onWindowDragOver)
  dragRecipeId.value = ''
  dragProductId.value = ''
  dragEntryId.value = ''
  dragTitle.value = ''
  dropTargetKey.value = ''
}

function onRecipeDragEnd() {
  clearDragState()
}

function onProductDragEnd() {
  clearDragState()
}

function onEntryDragEnd() {
  clearDragState()
}

function isDragActive(): boolean {
  return Boolean(dragRecipeId.value || dragProductId.value || dragEntryId.value)
}

function onSlotDragOver(event: DragEvent, date: string, slot: MealSlot) {
  if (!isDragActive() || !canEditPlanDate(date)) return
  event.preventDefault()
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = dragEntryId.value ? 'move' : 'copy'
  }
  dropTargetKey.value = slotKey(date, slot)
  selectDaySlot(date, slot)
}

function onSlotDragLeave(event: DragEvent, date: string, slot: MealSlot) {
  const next = event.relatedTarget
  if (
    next instanceof Node &&
    event.currentTarget instanceof Node &&
    event.currentTarget.contains(next)
  ) {
    return
  }
  if (dropTargetKey.value === slotKey(date, slot)) dropTargetKey.value = ''
}

function insertPositionBefore(
  date: string,
  slot: MealSlot,
  beforeEntryId: string,
  movingId: string,
): number {
  const siblings = entriesForSlot(mealPlanState.entries, date, slot).filter(
    (entry) => entry.id !== movingId,
  )
  const index = siblings.findIndex((entry) => entry.id === beforeEntryId)
  return index === -1 ? siblings.length : index
}

async function moveDraggedEntry(
  entryId: string,
  date: string,
  slot: MealSlot,
  position?: number,
): Promise<void> {
  const current = mealPlanState.entries.find((entry) => entry.id === entryId)
  if (!current || !canEditPlanDate(date)) return
  if (isRecipeEntry(current)) {
    const duplicate = entryForRecipeInSlot(mealPlanState.entries, date, slot, current.recipe.id)
    if (duplicate && duplicate.id !== entryId) return
  } else if (isProductEntry(current)) {
    const duplicate = entryForProductInSlot(mealPlanState.entries, date, slot, current.product.id)
    if (duplicate && duplicate.id !== entryId) return
  }
  if (isNoOpMealPlanMove(mealPlanState.entries, entryId, date, slot, position)) return
  selectDaySlot(date, slot)
  busyEntryId.value = entryId
  try {
    await moveMealPlanEntry(
      entryId,
      position === undefined ? { date, slot } : { date, slot, position },
    )
  } catch {
    /* error in state */
  } finally {
    busyEntryId.value = ''
  }
}

async function onSlotDrop(event: DragEvent, date: string, slot: MealSlot) {
  event.preventDefault()
  const entryId =
    event.dataTransfer?.getData(ENTRY_DRAG_MIME) || (dragEntryId.value ? dragEntryId.value : '')
  const recipeId = event.dataTransfer?.getData(DRAG_MIME) || (!entryId ? dragRecipeId.value : '')
  const productId =
    event.dataTransfer?.getData(PRODUCT_DRAG_MIME) ||
    (!entryId && !recipeId ? dragProductId.value : '')
  clearDragState()
  if (!canEditPlanDate(date)) return
  if (entryId) {
    await moveDraggedEntry(entryId, date, slot)
    return
  }
  selectDaySlot(date, slot)
  if (recipeId) {
    if (entryForRecipeInSlot(mealPlanState.entries, date, slot, recipeId)) return
    busyItemId.value = recipeId
    try {
      await addMealPlanEntry({ date, slot, recipeId })
    } catch {
      /* error in state */
    } finally {
      busyItemId.value = ''
    }
    return
  }
  if (!productId) return
  if (entryForProductInSlot(mealPlanState.entries, date, slot, productId)) return
  const product = productCollection.items.find((item) => item.id === productId)
  if (!product) return
  busyItemId.value = productId
  try {
    await addMealPlanEntry({
      date,
      slot,
      kind: 'product',
      productId,
      quantity: defaultProductQuantity(product.defaultUnit),
      unit: product.defaultUnit,
    })
  } catch {
    /* error in state */
  } finally {
    busyItemId.value = ''
  }
}

async function onEntryDrop(
  event: DragEvent,
  date: string,
  slot: MealSlot,
  beforeEntryId: string,
): Promise<void> {
  const entryId =
    event.dataTransfer?.getData(ENTRY_DRAG_MIME) || (dragEntryId.value ? dragEntryId.value : '')
  if (!entryId) return
  event.preventDefault()
  event.stopPropagation()
  clearDragState()
  if (!canEditPlanDate(date) || entryId === beforeEntryId) return
  const position = insertPositionBefore(date, slot, beforeEntryId, entryId)
  await moveDraggedEntry(entryId, date, slot, position)
}

function onEntryDragOver(event: DragEvent, date: string): void {
  if (!dragEntryId.value || !canEditPlanDate(date)) return
  event.preventDefault()
  event.stopPropagation()
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
}
</script>

<template>
  <AppFrame title="План" nav-active="plan">
    <template #action>
      <div class="meal-plan__actions">
        <UiTextButton @click="goShopping">К покупкам</UiTextButton>
        <UiWeekNav
          :label="periodLabel"
          :prev-disabled="weekPrevDisabled"
          :next-disabled="mealPlanState.loading"
          @prev="goPrevPeriod"
          @next="goNextPeriod"
        />
      </div>
    </template>
    <template #extra>
      <UiViewSwitch
        :model-value="mealPlanState.view"
        :disabled="mealPlanState.loading"
        @update:model-value="onViewChange"
      />
    </template>
    <template #default="{ layout }">
      <div class="meal-plan" :class="`meal-plan--${layout}`">
        <p
          v-if="mealPlanState.loading && mealPlanState.entries.length === 0"
          class="meal-plan__status"
        >
          Загрузка…
        </p>
        <p v-if="mealPlanState.error" class="meal-plan__error">{{ mealPlanState.error }}</p>

        <template v-if="mealPlanState.view === 'month'">
          <div class="meal-plan__month">
            <div class="meal-plan__weekdays">
              <span v-for="label in WEEKDAY_LABELS" :key="label" class="meal-plan__weekday">{{
                label
              }}</span>
            </div>
            <div class="meal-plan__month-grid">
              <button
                v-for="cell in monthCells"
                :key="cell.date"
                class="meal-plan__month-cell"
                :class="{
                  'meal-plan__month-cell--outside': !cell.inMonth,
                  'meal-plan__month-cell--today': cell.isToday,
                  'meal-plan__month-cell--selected': isSelected(cell.date),
                  'meal-plan__month-cell--busy': busyDates.has(cell.date),
                  'meal-plan__month-cell--past': cell.inMonth && isPastDate(cell.date),
                }"
                type="button"
                :disabled="!cell.inMonth"
                @click="selectDay(cell.date)"
              >
                <span class="meal-plan__month-day">{{ cell.day }}</span>
              </button>
            </div>
          </div>
        </template>

        <template v-else>
          <div v-if="layout !== 'desktop'" class="meal-plan__strip">
            <button
              v-for="(iso, index) in weekDays"
              :key="iso"
              class="meal-plan__strip-day"
              :class="{
                'meal-plan__strip-day--selected': isSelected(iso),
                'meal-plan__strip-day--today': isToday(iso),
                'meal-plan__strip-day--past': isPastDate(iso),
              }"
              type="button"
              @click="selectDay(iso)"
            >
              <span class="meal-plan__strip-label">{{ WEEKDAY_LABELS[index] }}</span>
              <span class="meal-plan__strip-number">{{ dayNumber(iso) }}</span>
            </button>
          </div>

          <p v-if="weekEmpty && !mealPlanState.loading" class="meal-plan__hint">
            Пока пусто — добавьте блюдо в слот или перетащите из панели
          </p>

          <div v-if="layout === 'desktop'" class="meal-plan__desktop">
            <div class="meal-plan__week-grid">
              <div
                v-for="(iso, dayIndex) in weekDays"
                :key="iso"
                class="meal-plan__day-col"
                :class="{
                  'meal-plan__day-col--selected': isSelected(iso),
                  'meal-plan__day-col--past': isPastDate(iso),
                }"
              >
                <button class="meal-plan__day-head" type="button" @click="selectDay(iso)">
                  <span>{{ WEEKDAY_LABELS[dayIndex] }}</span>
                  <strong>{{ dayNumber(iso) }}</strong>
                </button>
                <div
                  v-for="slot in MEAL_SLOTS"
                  :key="`${iso}-${slot}`"
                  class="meal-plan__slot"
                  :class="{
                    'meal-plan__slot--active': isSelected(iso) && selectedSlot === slot,
                    'meal-plan__slot--drop': dropTargetKey === slotKey(iso, slot),
                    'meal-plan__slot--past': isPastDate(iso),
                  }"
                  @click="selectDaySlot(iso, slot)"
                  @dragover="onSlotDragOver($event, iso, slot)"
                  @dragleave="onSlotDragLeave($event, iso, slot)"
                  @drop="onSlotDrop($event, iso, slot)"
                >
                  <div class="meal-plan__slot-head">
                    <span>{{ MEAL_SLOT_LABELS[slot] }}</span>
                  </div>
                  <div
                    v-for="entry in entriesForSlot(mealPlanState.entries, iso, slot)"
                    :key="entry.id"
                    class="meal-plan__entry"
                    :class="{ 'meal-plan__entry--dragging': dragEntryId === entry.id }"
                    :draggable="canEditPlanDate(iso) && !mealPlanState.mutating"
                    @dragstart="onEntryDragStart($event, entry.id, entryTitle(entry), iso)"
                    @dragend="onEntryDragEnd"
                    @dragover="onEntryDragOver($event, iso)"
                    @drop="onEntryDrop($event, iso, slot, entry.id)"
                  >
                    <span class="meal-plan__entry-title" :title="entryTitle(entry)">{{
                      entryTitle(entry)
                    }}</span>
                    <button
                      v-if="canEditPlanDate(iso)"
                      class="meal-plan__entry-remove"
                      type="button"
                      aria-label="Убрать"
                      :disabled="mealPlanState.mutating || busyEntryId === entry.id"
                      @click.stop="removeEntry(entry.id, iso)"
                    >
                      ×
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <aside class="meal-plan__panel">
              <h2 class="meal-plan__panel-title">Добавить в слот</h2>
              <p v-if="!selectedEditable" class="meal-plan__status">
                Прошедший день только для просмотра
              </p>
              <UiKindTabs v-model="panelKind" />
              <UiSearch v-model="panelQuery" :placeholder="searchPlaceholder" />
              <p v-if="panelError" class="meal-plan__error">{{ panelError }}</p>
              <p v-if="showRecipeLoading || showProductLoading" class="meal-plan__status">
                Загрузка…
              </p>
              <p v-else-if="showRecipeEmpty || showProductEmpty" class="meal-plan__status">
                Ничего не найдено
              </p>
              <ul
                v-else-if="panelKind === 'recipe' && recipesSynced"
                class="meal-plan__recipe-list"
              >
                <li v-for="recipe in recipeCollection.items" :key="recipe.id">
                  <UiPlanPickRow
                    :title="recipe.title"
                    :meta="recipeMeta(recipe)"
                    :action="recipeAction(recipe.id)"
                    :disabled="
                      !selectedEditable || mealPlanState.mutating || busyItemId === recipe.id
                    "
                    :draggable="selectedEditable"
                    :dragging="dragRecipeId === recipe.id"
                    @action="onPickRecipe(recipe.id)"
                    @dragstart="onRecipeDragStart($event, recipe.id, recipe.title)"
                    @dragend="onRecipeDragEnd"
                  />
                </li>
              </ul>
              <ul
                v-else-if="panelKind === 'product' && productsSynced"
                class="meal-plan__recipe-list"
              >
                <li v-for="product in productCollection.items" :key="product.id">
                  <UiPlanPickRow
                    :title="product.name"
                    :meta="productMeta(product.id, product.defaultUnit)"
                    :action="productAction(product.id)"
                    :disabled="
                      !selectedEditable || mealPlanState.mutating || busyItemId === product.id
                    "
                    :draggable="selectedEditable"
                    :dragging="dragProductId === product.id"
                    @action="onPickProduct(product.id, product.defaultUnit)"
                    @dragstart="onProductDragStart($event, product.id, product.name)"
                    @dragend="onProductDragEnd"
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
          </div>

          <div v-else class="meal-plan__day-slots">
            <section
              v-for="slot in MEAL_SLOTS"
              :key="slot"
              class="meal-plan__slot-card"
              :class="{
                'meal-plan__slot-card--past': !selectedEditable,
                'meal-plan__slot-card--drop':
                  dropTargetKey === slotKey(mealPlanState.selectedDate, slot),
              }"
              @dragover="onSlotDragOver($event, mealPlanState.selectedDate, slot)"
              @dragleave="onSlotDragLeave($event, mealPlanState.selectedDate, slot)"
              @drop="onSlotDrop($event, mealPlanState.selectedDate, slot)"
            >
              <div class="meal-plan__slot-head">
                <h2 class="meal-plan__slot-title">{{ MEAL_SLOT_LABELS[slot] }}</h2>
                <UiTextButton v-if="selectedEditable" @click="openAdd(slot)">
                  + Добавить
                </UiTextButton>
              </div>
              <p
                v-if="entriesForSlot(dayEntries, mealPlanState.selectedDate, slot).length === 0"
                class="meal-plan__slot-empty"
              >
                {{ selectedEditable ? 'Пусто' : 'Прошедший день' }}
              </p>
              <div
                v-for="entry in entriesForSlot(dayEntries, mealPlanState.selectedDate, slot)"
                :key="entry.id"
                class="meal-plan__entry"
                :class="{ 'meal-plan__entry--dragging': dragEntryId === entry.id }"
                :draggable="selectedEditable && !mealPlanState.mutating"
                @dragstart="
                  onEntryDragStart($event, entry.id, entryTitle(entry), mealPlanState.selectedDate)
                "
                @dragend="onEntryDragEnd"
                @dragover="onEntryDragOver($event, mealPlanState.selectedDate)"
                @drop="onEntryDrop($event, mealPlanState.selectedDate, slot, entry.id)"
              >
                <span class="meal-plan__entry-title" :title="entryTitle(entry)">{{
                  entryTitle(entry)
                }}</span>
                <button
                  v-if="selectedEditable"
                  class="meal-plan__entry-remove"
                  type="button"
                  aria-label="Убрать"
                  :disabled="mealPlanState.mutating || busyEntryId === entry.id"
                  @click="removeEntry(entry.id, mealPlanState.selectedDate)"
                >
                  ×
                </button>
              </div>
            </section>
          </div>
        </template>
      </div>

      <Teleport to="body">
        <div
          v-if="isDragging"
          class="meal-plan__ghost"
          :style="{
            transform: `translate(${dragPos.x + 12}px, ${dragPos.y + 12}px)`,
          }"
        >
          <UiDragGhost :title="dragTitle" />
        </div>
      </Teleport>
    </template>
  </AppFrame>
</template>

<style scoped>
.meal-plan {
  display: flex;
  flex-direction: column;
  gap: var(--space-16);
}

.meal-plan__actions {
  display: inline-flex;
  align-items: center;
  gap: var(--space-12);
}

.meal-plan__status,
.meal-plan__error,
.meal-plan__hint,
.meal-plan__slot-empty,
.meal-plan__panel-meta,
.meal-plan__recipe-meta {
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

.meal-plan__hint {
  padding: var(--space-12);
  border-radius: var(--radius-8);
  background: var(--editor-bg-accent-soft);
  color: var(--editor-text-accent);
}

.meal-plan__strip {
  display: flex;
  gap: var(--space-8);
  overflow-x: auto;
}

.meal-plan__strip-day {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-4);
  min-width: 40px;
  padding: var(--space-8);
  border: var(--stroke-1) solid transparent;
  border-radius: var(--radius-8);
  background: transparent;
  cursor: pointer;
}

.meal-plan__strip-day--selected {
  border-color: var(--editor-border-strong);
  background: var(--editor-bg-accent-soft);
}

.meal-plan__strip-day--past {
  opacity: 0.45;
}

.meal-plan__strip-label,
.meal-plan__strip-number {
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
}

.meal-plan__strip-number {
  font-size: var(--text-title-size);
  font-weight: var(--text-title-weight);
  color: var(--editor-text-primary);
}

.meal-plan__day-slots {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
}

.meal-plan__slot-card,
.meal-plan__slot {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  min-width: 0;
  padding: var(--space-12);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
}

.meal-plan__slot-card--past,
.meal-plan__slot--past,
.meal-plan__day-col--past {
  opacity: 0.55;
}

.meal-plan__slot-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-8);
}

.meal-plan__slot-title,
.meal-plan__panel-title,
.meal-plan__recipe-title,
.meal-plan__entry-title {
  margin: 0;
  font-size: var(--text-body-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-body-line);
  color: var(--editor-text-primary);
}

.meal-plan__entry-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
}

.meal-plan__slot-card .meal-plan__entry-title {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.meal-plan__entry {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  min-width: 0;
  padding: var(--space-4) 0;
}

.meal-plan__entry[draggable='true'] {
  cursor: grab;
}

.meal-plan__entry--dragging {
  opacity: 0.45;
}

.meal-plan__slot-card .meal-plan__entry {
  padding: var(--space-8);
  border-radius: var(--radius-8);
  background: var(--editor-bg-field);
}

.meal-plan__slot .meal-plan__entry-title {
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.meal-plan__entry-remove {
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  margin: 0;
  padding: 0;
  border: none;
  border-radius: var(--radius-4);
  background: transparent;
  color: var(--editor-text-secondary);
  font-size: var(--text-body-size);
  line-height: 1;
  cursor: pointer;
}

.meal-plan__entry-remove:hover:not(:disabled) {
  color: var(--editor-text-accent);
}

.meal-plan__entry-remove:disabled {
  color: var(--editor-text-disabled);
  cursor: default;
}

.meal-plan__desktop {
  display: flex;
  gap: var(--space-16);
  align-items: stretch;
}

.meal-plan__week-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: var(--space-8);
  flex: 1;
  min-width: 0;
}

.meal-plan__day-col {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  min-width: 0;
}

.meal-plan__day-col--selected .meal-plan__day-head {
  background: var(--editor-bg-accent-soft);
  color: var(--editor-text-accent);
}

.meal-plan__day-head {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-8);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-8);
  background: var(--editor-bg-surface);
  cursor: pointer;
}

.meal-plan__slot--active {
  border-color: var(--editor-border-strong);
}

.meal-plan__slot--drop,
.meal-plan__slot-card--drop {
  border-color: var(--editor-border-strong);
  background: var(--editor-bg-accent-soft);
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

.meal-plan__month {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
}

.meal-plan__weekdays,
.meal-plan__month-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: var(--space-8);
}

.meal-plan__weekday {
  text-align: center;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  color: var(--editor-text-secondary);
}

.meal-plan__month-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 52px;
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-8);
  background: var(--editor-bg-surface);
  cursor: pointer;
}

.meal-plan__month-cell--outside {
  opacity: 0.35;
  cursor: default;
}

.meal-plan__month-cell--past {
  opacity: 0.45;
}

.meal-plan__month-cell--today {
  border-color: var(--editor-border-strong);
}

.meal-plan__month-cell--selected {
  background: var(--editor-bg-accent-soft);
}

.meal-plan__month-cell--busy .meal-plan__month-day::after {
  content: '';
  display: block;
  width: 6px;
  height: 6px;
  margin: 4px auto 0;
  border-radius: 50%;
  background: var(--editor-bg-accent);
}

.meal-plan__month-day {
  font-size: var(--text-body-size);
  font-weight: var(--text-title-weight);
  color: var(--editor-text-primary);
}

.meal-plan__ghost {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 1000;
  pointer-events: none;
}
</style>
