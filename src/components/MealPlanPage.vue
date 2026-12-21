<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppFrame from '../layout/AppFrame.vue'
import {
  canEditPlanSlot,
  datesWithEntries,
  defaultProductQuantity,
  entriesForDate,
  entriesForSlot,
  entryForProductInSlot,
  entryForRecipeInSlot,
  entryTitle,
  isMealSlot,
  isNoOpMealPlanMove,
  isPastDate,
  isProductEntry,
  isMainEntry,
  isRecipeEntry,
  isWeekPrevDisabled,
  monthGrid,
  monthRange,
  monthTitle,
  oppositeRole,
  parseIsoDate,
  planIsEmpty,
  type MealPlanEntry,
  type MealSlot,
  type ServingMode,
  WEEKDAY_LABELS,
  weekDates,
  weekRange,
  weekTitle,
} from '../meal-plan/meal-plan.ts'
import { deadlineTodayIso } from '../meal-plan/slot-deadline.ts'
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
  updateMealPlanEntryRole,
  updateMealPlanEntryServing,
} from '../meal-plan/meal-plan-collection.ts'
import {
  loadSlotServingData,
  slotServingData,
  slotServingNutrition,
} from '../meal-plan/slot-serving-data.ts'
import { defaultEaterIds, nextEaterIds } from '../meal-plan/slot-serving.ts'
import { productCollection } from '../products/product-collection.ts'
import MealPlanAddPanel from './MealPlanAddPanel.vue'
import MealPlanDaySlots from './MealPlanDaySlots.vue'
import MealPlanSlotPanel from './MealPlanSlotPanel.vue'
import MealPlanWeekGrid from './MealPlanWeekGrid.vue'
import UiDragGhost from './ui/UiDragGhost.vue'
import { type KindTab } from './ui/UiKindTabs.vue'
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
const monthCells = computed(() => monthGrid(anchor.value, now.value))
const busyDates = computed(() => datesWithEntries(mealPlanState.entries))
const dayEntries = computed(() => entriesForDate(mealPlanState.entries, mealPlanState.selectedDate))
const servingNutrition = computed(() => slotServingNutrition())
const selectedSlotEntries = computed(() =>
  entriesForSlot(mealPlanState.entries, mealPlanState.selectedDate, selectedSlot.value),
)
const showSlotPanel = computed(() => selectedSlotEntries.value.some((entry) => isMainEntry(entry)))
const weekEmpty = computed(() => planIsEmpty(mealPlanState.entries))
const now = ref(new Date())
const selectedEditable = computed(() =>
  canEditPlanSlot(mealPlanState.selectedDate, selectedSlot.value, now.value),
)
const weekPrevDisabled = computed(
  () =>
    mealPlanState.loading || (mealPlanState.view === 'week' && isWeekPrevDisabled(anchor.value)),
)

const DRAG_MIME = 'application/x-meal-plan-recipe'
const PRODUCT_DRAG_MIME = 'application/x-meal-plan-product'
const ENTRY_DRAG_MIME = 'application/x-meal-plan-entry'

const isDragging = computed(() =>
  Boolean(dragRecipeId.value || dragProductId.value || dragEntryId.value),
)

let clockId = 0

onMounted(() => {
  applyPlanReturnQuery()
  void loadMealPlan().catch(() => undefined)
  void loadSlotServingData(mealPlanState.entries).catch(() => undefined)
  clockId = window.setInterval(() => {
    now.value = new Date()
  }, 30_000)
})

onUnmounted(() => {
  window.removeEventListener('dragover', onWindowDragOver)
  window.clearInterval(clockId)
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

watch(
  () =>
    mealPlanState.entries
      .map((entry) =>
        entry.kind === 'recipe'
          ? `r:${entry.recipe.id}`
          : `p:${entry.product.id}:${entry.quantity}`,
      )
      .join('|'),
  () => {
    void loadSlotServingData(mealPlanState.entries).catch(() => undefined)
  },
)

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
  if (!canEditPlanSlot(mealPlanState.selectedDate, slot, now.value)) return
  selectedSlot.value = slot
  void router.push({
    path: '/plan/add',
    query: { date: mealPlanState.selectedDate, slot },
  })
}

async function removeEntry(id: string, date: string) {
  const entry = mealPlanState.entries.find((item) => item.id === id)
  if (mealPlanState.mutating || !entry || !canEditPlanSlot(date, entry.slot, now.value)) return
  busyEntryId.value = id
  try {
    await removeMealPlanEntry(id)
  } catch {
    /* error in state */
  } finally {
    busyEntryId.value = ''
  }
}

async function toggleEntryRole(entry: MealPlanEntry) {
  if (
    mealPlanState.mutating ||
    !canEditPlanSlot(entry.date, entry.slot, now.value) ||
    !isProductEntry(entry)
  )
    return
  busyEntryId.value = entry.id
  try {
    await updateMealPlanEntryRole(entry.id, oppositeRole(entry.role))
  } catch {
    /* error in state */
  } finally {
    busyEntryId.value = ''
  }
}

async function setEntryServingMode(entry: MealPlanEntry, mode: ServingMode) {
  if (
    mealPlanState.mutating ||
    !canEditPlanSlot(entry.date, entry.slot, now.value) ||
    !isMainEntry(entry)
  )
    return
  if (entry.servingMode === mode) return
  busyEntryId.value = entry.id
  try {
    if (mode === 'eaters') {
      const eaterMemberIds = defaultEaterIds(slotServingData.family)
      if (eaterMemberIds.length === 0) return
      await updateMealPlanEntryServing(entry.id, { servingMode: 'eaters', eaterMemberIds })
    } else {
      await updateMealPlanEntryServing(entry.id, { servingMode: 'portions' })
    }
  } catch {
    /* error in state */
  } finally {
    busyEntryId.value = ''
  }
}

async function changeEntryPortions(entry: MealPlanEntry, portions: number) {
  if (
    mealPlanState.mutating ||
    !canEditPlanSlot(entry.date, entry.slot, now.value) ||
    !isMainEntry(entry)
  )
    return
  if (entry.servingMode !== 'portions' || entry.portions === portions) return
  if (!Number.isInteger(portions) || portions < 1) return
  busyEntryId.value = entry.id
  try {
    await updateMealPlanEntryServing(entry.id, { servingMode: 'portions', portions })
  } catch {
    /* error in state */
  } finally {
    busyEntryId.value = ''
  }
}

async function toggleEntryEater(entry: MealPlanEntry, memberId: string) {
  if (
    mealPlanState.mutating ||
    !canEditPlanSlot(entry.date, entry.slot, now.value) ||
    !isMainEntry(entry)
  )
    return
  if (entry.servingMode !== 'eaters') return
  const eaterMemberIds = nextEaterIds(
    entry.eaterMemberIds,
    memberId,
    slotServingData.family.map((member) => member.id),
  )
  if (eaterMemberIds === null) return
  busyEntryId.value = entry.id
  try {
    await updateMealPlanEntryServing(entry.id, { servingMode: 'eaters', eaterMemberIds })
  } catch {
    /* error in state */
  } finally {
    busyEntryId.value = ''
  }
}

function onSlotEntryDragStart(event: DragEvent, entry: MealPlanEntry, date: string) {
  onEntryDragStart(event, entry.id, entryTitle(entry), date, entry.slot)
}

function dayNumber(isoDate: string): string {
  const date = parseIsoDate(isoDate)
  return date ? String(date.getDate()) : ''
}

function isSelected(isoDate: string): boolean {
  return isoDate === mealPlanState.selectedDate
}

function isToday(isoDate: string): boolean {
  return isoDate === deadlineTodayIso(now.value)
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

function onEntryDragStart(
  event: DragEvent,
  entryId: string,
  title: string,
  date: string,
  slot: MealSlot,
): void {
  if (!canEditPlanSlot(date, slot, now.value) || mealPlanState.mutating) {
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
  if (!isDragActive() || !canEditPlanSlot(date, slot, now.value)) return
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
  if (
    !current ||
    !canEditPlanSlot(current.date, current.slot, now.value) ||
    !canEditPlanSlot(date, slot, now.value)
  )
    return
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
  if (!canEditPlanSlot(date, slot, now.value)) return
  if (entryId) {
    await moveDraggedEntry(entryId, date, slot)
    return
  }
  selectDaySlot(date, slot)
  if (recipeId) {
    if (entryForRecipeInSlot(mealPlanState.entries, date, slot, recipeId)) return
    try {
      await addMealPlanEntry({ date, slot, recipeId })
    } catch {
      /* error in state */
    }
    return
  }
  if (!productId) return
  if (entryForProductInSlot(mealPlanState.entries, date, slot, productId)) return
  const product = productCollection.items.find((item) => item.id === productId)
  if (!product) return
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
  if (!canEditPlanSlot(date, slot, now.value) || entryId === beforeEntryId) return
  const position = insertPositionBefore(date, slot, beforeEntryId, entryId)
  await moveDraggedEntry(entryId, date, slot, position)
}

function onEntryDragOver(event: DragEvent, date: string, slot: MealSlot): void {
  if (!dragEntryId.value || !canEditPlanSlot(date, slot, now.value)) return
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
            <MealPlanWeekGrid
              :week-days="weekDays"
              :selected-date="mealPlanState.selectedDate"
              :now="now"
              :selected-slot="selectedSlot"
              :entries="mealPlanState.entries"
              :drop-target-key="dropTargetKey"
              :busy-entry-id="busyEntryId"
              :drag-entry-id="dragEntryId"
              :mutating="mealPlanState.mutating"
              @select-day="selectDay"
              @select-day-slot="selectDaySlot"
              @slot-dragover="onSlotDragOver"
              @slot-dragleave="onSlotDragLeave"
              @slot-drop="onSlotDrop"
              @remove="removeEntry"
              @toggle-role="toggleEntryRole"
              @entry-dragstart="onSlotEntryDragStart"
              @entry-dragend="onEntryDragEnd"
              @entry-dragover="onEntryDragOver"
              @entry-drop="onEntryDrop"
            />

            <MealPlanSlotPanel
              v-if="showSlotPanel"
              :selected-date="mealPlanState.selectedDate"
              :selected-slot="selectedSlot"
              :editable="selectedEditable"
              :mutating="mealPlanState.mutating"
              :busy-entry-id="busyEntryId"
              :entries="mealPlanState.entries"
              :family-members="slotServingData.family"
              :nutrition="servingNutrition"
              @set-serving-mode="setEntryServingMode"
              @toggle-eater="toggleEntryEater"
              @change-portions="changeEntryPortions"
            />
            <MealPlanAddPanel
              v-else
              v-model:kind="panelKind"
              v-model:query="panelQuery"
              :selected-date="mealPlanState.selectedDate"
              :selected-slot="selectedSlot"
              :selected-editable="selectedEditable"
              :entries="mealPlanState.entries"
              :mutating="mealPlanState.mutating"
              :drag-recipe-id="dragRecipeId"
              :drag-product-id="dragProductId"
              @recipe-dragstart="onRecipeDragStart"
              @recipe-dragend="onRecipeDragEnd"
              @product-dragstart="onProductDragStart"
              @product-dragend="onProductDragEnd"
            />
          </div>

          <MealPlanDaySlots
            v-else
            :selected-date="mealPlanState.selectedDate"
            :now="now"
            :day-entries="dayEntries"
            :drop-target-key="dropTargetKey"
            :busy-entry-id="busyEntryId"
            :drag-entry-id="dragEntryId"
            :mutating="mealPlanState.mutating"
            :show-slot-goals="layout === 'phone'"
            :family-members="slotServingData.family"
            :nutrition="servingNutrition"
            @open-add="openAdd"
            @slot-dragover="onSlotDragOver"
            @slot-dragleave="onSlotDragLeave"
            @slot-drop="onSlotDrop"
            @remove="removeEntry"
            @toggle-role="toggleEntryRole"
            @set-serving-mode="setEntryServingMode"
            @toggle-eater="toggleEntryEater"
            @change-portions="changeEntryPortions"
            @entry-dragstart="onSlotEntryDragStart"
            @entry-dragend="onEntryDragEnd"
            @entry-dragover="onEntryDragOver"
            @entry-drop="onEntryDrop"
          />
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
.meal-plan__hint {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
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

.meal-plan__desktop {
  display: flex;
  gap: var(--space-16);
  align-items: stretch;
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
