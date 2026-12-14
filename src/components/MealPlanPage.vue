<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppFrame from '../layout/AppFrame.vue'
import {
  datesWithEntries,
  entriesForDate,
  entriesForSlot,
  formatIsoDate,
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
  goNextPeriod,
  goPrevPeriod,
  loadMealPlan,
  mealPlanState,
  removeMealPlanEntry,
  setPlanView,
  setSelectedDate,
  addMealPlanEntry,
} from '../meal-plan/meal-plan-collection.ts'
import { loadRecipes, recipeCollection } from '../recipes/recipe-collection.ts'
import { timeLabel } from '../recipes/recipe-list.ts'
import UiSearch from './ui/UiSearch.vue'
import UiTextButton from './ui/UiTextButton.vue'
import UiViewSwitch from './ui/UiViewSwitch.vue'
import UiWeekNav from './ui/UiWeekNav.vue'

const router = useRouter()
const recipeQuery = ref('')
const selectedSlot = ref<MealSlot>('breakfast')
const addingRecipeId = ref('')

const anchor = computed(() => parseIsoDate(mealPlanState.anchorDate) ?? new Date())
const periodLabel = computed(() =>
  mealPlanState.view === 'week' ? weekTitle(anchor.value) : monthTitle(anchor.value),
)
const weekDays = computed(() => weekDates(anchor.value))
const monthCells = computed(() => monthGrid(anchor.value))
const busyDates = computed(() => datesWithEntries(mealPlanState.entries))
const dayEntries = computed(() => entriesForDate(mealPlanState.entries, mealPlanState.selectedDate))
const weekEmpty = computed(() => planIsEmpty(mealPlanState.entries))

const PLAN_RECIPE_PAGE_SIZE = 100

const recipesSynced = computed(
  () =>
    recipeCollection.q === recipeQuery.value && recipeCollection.pageSize === PLAN_RECIPE_PAGE_SIZE,
)

const showRecipeLoading = computed(() => recipeCollection.loading && !recipesSynced.value)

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
  selectedSlot.value = slot
  void router.push({
    path: '/plan/add',
    query: { date: mealPlanState.selectedDate, slot },
  })
}

async function addFromPanel(recipeId: string) {
  if (mealPlanState.mutating || addingRecipeId.value) return
  addingRecipeId.value = recipeId
  try {
    await addMealPlanEntry({
      date: mealPlanState.selectedDate,
      slot: selectedSlot.value,
      recipeId,
    })
  } catch {
    /* error in state */
  } finally {
    addingRecipeId.value = ''
  }
}

async function removeEntry(id: string) {
  if (mealPlanState.mutating) return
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
</script>

<template>
  <AppFrame title="План" nav-active="plan">
    <template #action>
      <UiWeekNav
        :label="periodLabel"
        :disabled="mealPlanState.loading"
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
              }"
              type="button"
              @click="selectDay(iso)"
            >
              <span class="meal-plan__strip-label">{{ WEEKDAY_LABELS[index] }}</span>
              <span class="meal-plan__strip-number">{{ dayNumber(iso) }}</span>
            </button>
          </div>

          <p v-if="weekEmpty && !mealPlanState.loading" class="meal-plan__hint">
            Пока пусто — добавьте блюдо в слот или из панели рецептов
          </p>

          <div v-if="layout === 'desktop'" class="meal-plan__desktop">
            <div class="meal-plan__week-grid">
              <div
                v-for="(iso, dayIndex) in weekDays"
                :key="iso"
                class="meal-plan__day-col"
                :class="{ 'meal-plan__day-col--selected': isSelected(iso) }"
              >
                <button class="meal-plan__day-head" type="button" @click="selectDay(iso)">
                  <span>{{ WEEKDAY_LABELS[dayIndex] }}</span>
                  <strong>{{ dayNumber(iso) }}</strong>
                </button>
                <div
                  v-for="slot in MEAL_SLOTS"
                  :key="`${iso}-${slot}`"
                  class="meal-plan__slot"
                  :class="{ 'meal-plan__slot--active': isSelected(iso) && selectedSlot === slot }"
                  @click="selectDaySlot(iso, slot)"
                >
                  <div class="meal-plan__slot-head">
                    <span>{{ MEAL_SLOT_LABELS[slot] }}</span>
                  </div>
                  <div
                    v-for="entry in entriesForSlot(mealPlanState.entries, iso, slot)"
                    :key="entry.id"
                    class="meal-plan__entry"
                  >
                    <span class="meal-plan__entry-title">{{ entry.recipe.title }}</span>
                    <UiTextButton
                      :disabled="mealPlanState.mutating"
                      @click.stop="removeEntry(entry.id)"
                    >
                      Убрать
                    </UiTextButton>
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
              <UiSearch v-model="recipeQuery" />
              <p v-if="recipeCollection.error" class="meal-plan__error">
                {{ recipeCollection.error }}
              </p>
              <p v-if="showRecipeLoading" class="meal-plan__status">Загрузка…</p>
              <p v-else-if="showRecipeEmpty" class="meal-plan__status">Ничего не найдено</p>
              <ul v-else-if="recipesSynced" class="meal-plan__recipe-list">
                <li
                  v-for="recipe in recipeCollection.items"
                  :key="recipe.id"
                  class="meal-plan__recipe-row"
                >
                  <div>
                    <p class="meal-plan__recipe-title">{{ recipe.title }}</p>
                    <p class="meal-plan__recipe-meta">{{ timeLabel(recipe.minutes) }}</p>
                  </div>
                  <UiTextButton
                    :disabled="mealPlanState.mutating || addingRecipeId === recipe.id"
                    @click="addFromPanel(recipe.id)"
                  >
                    Добавить
                  </UiTextButton>
                </li>
              </ul>
            </aside>
          </div>

          <div v-else class="meal-plan__day-slots">
            <section v-for="slot in MEAL_SLOTS" :key="slot" class="meal-plan__slot-card">
              <div class="meal-plan__slot-head">
                <h2 class="meal-plan__slot-title">{{ MEAL_SLOT_LABELS[slot] }}</h2>
                <UiTextButton @click="openAdd(slot)">+ Добавить</UiTextButton>
              </div>
              <p
                v-if="entriesForSlot(dayEntries, mealPlanState.selectedDate, slot).length === 0"
                class="meal-plan__slot-empty"
              >
                Пусто
              </p>
              <div
                v-for="entry in entriesForSlot(dayEntries, mealPlanState.selectedDate, slot)"
                :key="entry.id"
                class="meal-plan__entry"
              >
                <span class="meal-plan__entry-title">{{ entry.recipe.title }}</span>
                <UiTextButton :disabled="mealPlanState.mutating" @click="removeEntry(entry.id)">
                  Убрать
                </UiTextButton>
              </div>
            </section>
          </div>
        </template>
      </div>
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
  padding: var(--space-12);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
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

.meal-plan__entry {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-8);
  padding: var(--space-8);
  border-radius: var(--radius-8);
  background: var(--editor-bg-field);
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

.meal-plan__recipe-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-8);
  padding: var(--space-8);
  border-radius: var(--radius-8);
  background: var(--editor-bg-field);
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
</style>
