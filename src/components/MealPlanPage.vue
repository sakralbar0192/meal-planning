<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppFrame from '../layout/AppFrame.vue'
import {
  canEditPlanDate,
  datesWithEntries,
  entriesForDate,
  entriesForSlot,
  entryForRecipeInSlot,
  formatIsoDate,
  isPastDate,
  isWeekPrevDisabled,
  MEAL_SLOT_LABELS,
  MEAL_SLOTS,
  monthGrid,
  monthRange,
  monthTitle,
  parseIsoDate,
  planIsEmpty,
  type MealSlot,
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
  removeMealPlanEntry,
  setPlanView,
  setSelectedDate,
} from '../meal-plan/meal-plan-collection.ts'
import { loadRecipes, recipeCollection } from '../recipes/recipe-collection.ts'
import { timeLabel } from '../recipes/recipe-list.ts'
import UiDragGhost from './ui/UiDragGhost.vue'
import UiPlanPickRow from './ui/UiPlanPickRow.vue'
import UiSearch from './ui/UiSearch.vue'
import UiTextButton from './ui/UiTextButton.vue'
import UiViewSwitch from './ui/UiViewSwitch.vue'
import UiWeekNav from './ui/UiWeekNav.vue'

const router = useRouter()
const recipeQuery = ref('')
const selectedSlot = ref<MealSlot>('breakfast')
const busyRecipeId = ref('')
const dragRecipeId = ref('')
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
    mealPlanState.loading ||
    (mealPlanState.view === 'week' && isWeekPrevDisabled(anchor.value)),
)

const PLAN_RECIPE_PAGE_SIZE = 100
const DRAG_MIME = 'application/x-meal-plan-recipe'

const recipesSynced = computed(
  () =>
    recipeCollection.q === recipeQuery.value &&
    recipeCollection.pageSize === PLAN_RECIPE_PAGE_SIZE,
)

const showRecipeLoading = computed(
  () => recipeCollection.loading && !recipesSynced.value,
)

const showRecipeEmpty = computed(
  () =>
    recipesSynced.value &&
    !recipeCollection.loading &&
    !recipeCollection.error &&
    recipeCollection.items.length === 0,
)

onMounted(() => {
  void loadMealPlan().catch(() => undefined)
  void loadRecipes({ q: '', page: 1, pageSize: PLAN_RECIPE_PAGE_SIZE }).catch(() => undefined)
})

onUnmounted(() => {
  window.removeEventListener('dragover', onWindowDragOver)
})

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

watch(recipeQuery, (value) => {
  void loadRecipes({ q: value, page: 1, pageSize: PLAN_RECIPE_PAGE_SIZE }).catch(() => undefined)
})

function onViewChange(view: 'week' | 'month') {
  setPlanView(view)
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

function pickAction(recipeId: string): 'add' | 'remove' {
  return entryForRecipeInSlot(
    mealPlanState.entries,
    mealPlanState.selectedDate,
    selectedSlot.value,
    recipeId,
  )
    ? 'remove'
    : 'add'
}

async function onPickRow(recipeId: string) {
  if (mealPlanState.mutating || busyRecipeId.value || !selectedEditable.value) return
  const existing = entryForRecipeInSlot(
    mealPlanState.entries,
    mealPlanState.selectedDate,
    selectedSlot.value,
    recipeId,
  )
  busyRecipeId.value = recipeId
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
    busyRecipeId.value = ''
  }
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

function slotKey(date: string, slot: MealSlot): string {
  return `${date}:${slot}`
}

function onWindowDragOver(event: DragEvent) {
  if (!dragRecipeId.value) return
  if (event.clientX === 0 && event.clientY === 0) return
  dragPos.value = { x: event.clientX, y: event.clientY }
}

function onRecipeDragStart(event: DragEvent, recipeId: string, title: string) {
  if (pickAction(recipeId) !== 'add') {
    event.preventDefault()
    return
  }
  dragRecipeId.value = recipeId
  dragTitle.value = title
  dropTargetKey.value = ''
  event.dataTransfer?.setData(DRAG_MIME, recipeId)
  event.dataTransfer?.setData('text/plain', recipeId)
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'copy'
  const blank = document.createElement('div')
  blank.style.width = '1px'
  blank.style.height = '1px'
  blank.style.opacity = '0'
  document.body.appendChild(blank)
  event.dataTransfer?.setDragImage(blank, 0, 0)
  requestAnimationFrame(() => blank.remove())
  window.addEventListener('dragover', onWindowDragOver)
}

function onRecipeDragEnd() {
  window.removeEventListener('dragover', onWindowDragOver)
  dragRecipeId.value = ''
  dragTitle.value = ''
  dropTargetKey.value = ''
}

function onSlotDragOver(event: DragEvent, date: string, slot: MealSlot) {
  if (!dragRecipeId.value || !canEditPlanDate(date)) return
  event.preventDefault()
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
  dropTargetKey.value = slotKey(date, slot)
  selectDay(date)
  selectedSlot.value = slot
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

async function onSlotDrop(event: DragEvent, date: string, slot: MealSlot) {
  event.preventDefault()
  const recipeId =
    event.dataTransfer?.getData(DRAG_MIME) ||
    event.dataTransfer?.getData('text/plain') ||
    dragRecipeId.value
  onRecipeDragEnd()
  if (!recipeId || !canEditPlanDate(date)) return
  if (entryForRecipeInSlot(mealPlanState.entries, date, slot, recipeId)) return
  selectDay(date)
  selectedSlot.value = slot
  busyRecipeId.value = recipeId
  try {
    await addMealPlanEntry({ date, slot, recipeId })
  } catch {
    /* error in state */
  } finally {
    busyRecipeId.value = ''
  }
}
</script>

<template>
  <AppFrame title="План" nav-active="plan">
    <template #action>
      <UiWeekNav
        :label="periodLabel"
        :prev-disabled="weekPrevDisabled"
        :next-disabled="mealPlanState.loading"
        @prev="goPrevPeriod"
        @next="goNextPeriod"
      />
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
        <p v-if="mealPlanState.loading && mealPlanState.entries.length === 0" class="meal-plan__status">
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
            Пока пусто — добавьте блюдо в слот или перетащите из панели рецептов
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
                  @click="
                    selectDay(iso);
                    selectedSlot = slot
                  "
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
                  >
                    <span class="meal-plan__entry-title" :title="entry.recipe.title">{{
                      entry.recipe.title
                    }}</span>
                    <button
                      v-if="canEditPlanDate(iso)"
                      class="meal-plan__entry-remove"
                      type="button"
                      aria-label="Убрать"
                      :disabled="mealPlanState.mutating"
                      @click.stop="removeEntry(entry.id, iso)"
                    >
                      ×
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <aside class="meal-plan__panel">
              <h2 class="meal-plan__panel-title">Рецепты</h2>
              <p class="meal-plan__panel-meta">
                {{ MEAL_SLOT_LABELS[selectedSlot] }} ·
                {{ dayNumber(mealPlanState.selectedDate) }}
              </p>
              <p v-if="!selectedEditable" class="meal-plan__status">
                Прошедший день только для просмотра
              </p>
              <UiSearch v-model="recipeQuery" />
              <p v-if="recipeCollection.error" class="meal-plan__error">
                {{ recipeCollection.error }}
              </p>
              <p v-if="showRecipeLoading" class="meal-plan__status">Загрузка…</p>
              <p v-else-if="showRecipeEmpty" class="meal-plan__status">Ничего не найдено</p>
              <ul v-else-if="recipesSynced" class="meal-plan__recipe-list">
                <li v-for="recipe in recipeCollection.items" :key="recipe.id">
                  <UiPlanPickRow
                    :title="recipe.title"
                    :meta="timeLabel(recipe.minutes)"
                    :action="pickAction(recipe.id)"
                    :disabled="
                      !selectedEditable ||
                      mealPlanState.mutating ||
                      busyRecipeId === recipe.id
                    "
                    :draggable="selectedEditable"
                    :dragging="dragRecipeId === recipe.id"
                    @action="onPickRow(recipe.id)"
                    @dragstart="onRecipeDragStart($event, recipe.id, recipe.title)"
                    @dragend="onRecipeDragEnd"
                  />
                </li>
              </ul>
            </aside>
          </div>

          <div v-else class="meal-plan__day-slots">
            <section
              v-for="slot in MEAL_SLOTS"
              :key="slot"
              class="meal-plan__slot-card"
              :class="{ 'meal-plan__slot-card--past': !selectedEditable }"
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
              >
                <span class="meal-plan__entry-title" :title="entry.recipe.title">{{
                  entry.recipe.title
                }}</span>
                <button
                  v-if="selectedEditable"
                  class="meal-plan__entry-remove"
                  type="button"
                  aria-label="Убрать"
                  :disabled="mealPlanState.mutating"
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
          v-if="dragRecipeId"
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
  text-overflow: ellipsis;
  white-space: nowrap;
}

.meal-plan__entry {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  min-width: 0;
  padding: var(--space-4) 0;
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

.meal-plan__slot--drop {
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
