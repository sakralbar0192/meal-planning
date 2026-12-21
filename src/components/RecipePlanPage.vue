<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppFrame from '../layout/AppFrame.vue'
import {
  canEditPlanDate,
  canEditPlanSlot,
  formatIsoDate,
  isPastDate,
  MEAL_SLOT_LABELS,
  MEAL_SLOTS,
  monthGrid,
  monthTitle,
  parseIsoDate,
  shiftMonth,
  type MealSlot,
  WEEKDAY_LABELS,
} from '../meal-plan/meal-plan.ts'
import { deadlineTodayIso } from '../meal-plan/slot-deadline.ts'
import { addMealPlanEntry, mealPlanState } from '../meal-plan/meal-plan-collection.ts'
import type { Recipe } from '../recipes/recipe.ts'
import { getRecipe, RecipesApiError } from '../recipes/recipes-api.ts'
import UiButton from './ui/UiButton.vue'
import UiSlotChip from './ui/UiSlotChip.vue'
import UiWeekNav from './ui/UiWeekNav.vue'

const props = defineProps<{
  id: string
}>()

const router = useRouter()
const recipe = ref<Recipe | null>(null)
const loading = ref(false)
const loadError = ref('')
const saving = ref(false)
const saveError = ref('')
const now = ref(new Date())
const monthAnchor = ref(deadlineTodayIso())
const selectedDate = ref(deadlineTodayIso())
const selectedSlot = ref<MealSlot | null>(null)
const confirmed = ref(false)

const anchorDate = computed(() => parseIsoDate(monthAnchor.value) ?? new Date())
const cells = computed(() => monthGrid(anchorDate.value, now.value))
const title = computed(() => monthTitle(anchorDate.value))
const canSubmit = computed(
  () =>
    Boolean(selectedDate.value && selectedSlot.value && recipe.value) &&
    Boolean(
      selectedSlot.value && canEditPlanSlot(selectedDate.value, selectedSlot.value, now.value),
    ),
)

let loadSequence = 0

watch(
  () => props.id,
  (id) => {
    void load(id)
  },
  { immediate: true },
)

let clockId = 0

onMounted(() => {
  const preferred = mealPlanState.selectedDate || deadlineTodayIso(now.value)
  selectedDate.value = canEditPlanDate(preferred, now.value)
    ? preferred
    : deadlineTodayIso(now.value)
  monthAnchor.value = selectedDate.value
  clockId = window.setInterval(() => {
    now.value = new Date()
  }, 30_000)
})

onUnmounted(() => {
  window.clearInterval(clockId)
})

async function load(id: string) {
  const sequence = ++loadSequence
  loading.value = true
  loadError.value = ''
  recipe.value = null
  confirmed.value = false
  try {
    const loaded = await getRecipe(id)
    if (sequence !== loadSequence) return
    recipe.value = loaded
  } catch (error) {
    if (sequence !== loadSequence) return
    if (error instanceof RecipesApiError && error.status === 404) {
      void router.replace('/')
      return
    }
    loadError.value = error instanceof Error ? error.message : 'Не удалось загрузить рецепт'
  } finally {
    if (sequence === loadSequence) loading.value = false
  }
}

function goBack() {
  void router.push(`/recipes/${props.id}`)
}

function prevMonth() {
  monthAnchor.value = formatIsoDate(shiftMonth(anchorDate.value, -1))
}

function nextMonth() {
  monthAnchor.value = formatIsoDate(shiftMonth(anchorDate.value, 1))
}

function pickDay(isoDate: string, inMonth: boolean) {
  if (!inMonth || !canEditPlanDate(isoDate)) return
  selectedDate.value = isoDate
  confirmed.value = false
}

function pickSlot(slot: MealSlot) {
  if (!canEditPlanSlot(selectedDate.value, slot, now.value)) return
  selectedSlot.value = slot
  confirmed.value = false
}

async function submit() {
  if (!canSubmit.value || !recipe.value || !selectedSlot.value || saving.value) return
  saving.value = true
  saveError.value = ''
  try {
    await addMealPlanEntry({
      date: selectedDate.value,
      slot: selectedSlot.value,
      recipeId: recipe.value.id,
    })
    confirmed.value = true
    void router.push('/plan')
  } catch (error) {
    saveError.value = error instanceof Error ? error.message : 'Не удалось добавить в план'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <AppFrame title="В план" nav-active="plan" :show-tab-bar="false">
    <template #header>
      <div class="recipe-plan__bar">
        <button class="recipe-plan__back" type="button" @click="goBack">‹ Назад</button>
        <h1 class="recipe-plan__heading">Добавить в план</h1>
      </div>
    </template>
    <template #default>
      <p v-if="loading" class="recipe-plan__status">Загрузка…</p>
      <p v-else-if="loadError" class="recipe-plan__error">{{ loadError }}</p>
      <div v-else-if="recipe" class="recipe-plan">
        <section class="recipe-plan__summary">
          <p class="recipe-plan__label">Рецепт</p>
          <p class="recipe-plan__title">{{ recipe.title }}</p>
        </section>

        <section class="recipe-plan__calendar">
          <div class="recipe-plan__month-bar">
            <span class="recipe-plan__month-title">{{ title }}</span>
            <UiWeekNav :label="''" @prev="prevMonth" @next="nextMonth" />
          </div>
          <div class="recipe-plan__weekdays">
            <span v-for="label in WEEKDAY_LABELS" :key="label">{{ label }}</span>
          </div>
          <div class="recipe-plan__grid">
            <button
              v-for="cell in cells"
              :key="cell.date"
              class="recipe-plan__day"
              :class="{
                'recipe-plan__day--outside': !cell.inMonth,
                'recipe-plan__day--selected': cell.date === selectedDate,
                'recipe-plan__day--today': cell.isToday,
                'recipe-plan__day--past': cell.inMonth && isPastDate(cell.date),
              }"
              type="button"
              :disabled="!cell.inMonth || isPastDate(cell.date)"
              @click="pickDay(cell.date, cell.inMonth)"
            >
              {{ cell.day }}
            </button>
          </div>
        </section>

        <section class="recipe-plan__slots">
          <p class="recipe-plan__label">Приём пищи</p>
          <div class="recipe-plan__chips">
            <UiSlotChip
              v-for="slot in MEAL_SLOTS"
              :key="slot"
              :label="MEAL_SLOT_LABELS[slot]"
              :selected="selectedSlot === slot"
              :disabled="!canEditPlanSlot(selectedDate, slot, now)"
              @select="pickSlot(slot)"
            />
          </div>
        </section>

        <p v-if="saveError" class="recipe-plan__error">{{ saveError }}</p>
        <UiButton :disabled="!canSubmit" :loading="saving" @click="submit">
          {{ saving ? 'Добавление…' : confirmed ? 'Добавлено' : 'Добавить' }}
        </UiButton>
      </div>
    </template>
  </AppFrame>
</template>

<style scoped>
.recipe-plan__bar {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  padding: var(--space-24) var(--space-20) var(--space-16);
}

.recipe-plan__back {
  align-self: flex-start;
  border: none;
  background: transparent;
  padding: 0;
  font-size: var(--text-meta-size);
  color: var(--editor-text-secondary);
  cursor: pointer;
}

.recipe-plan__heading {
  margin: 0;
  font-size: var(--text-display-size);
  font-weight: var(--text-display-weight);
  line-height: var(--text-display-line);
}

.recipe-plan {
  display: flex;
  flex-direction: column;
  gap: var(--space-20);
}

.recipe-plan__summary,
.recipe-plan__calendar,
.recipe-plan__slots {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
  padding: var(--space-16);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
}

.recipe-plan__label,
.recipe-plan__status,
.recipe-plan__error {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
}

.recipe-plan__error {
  color: var(--editor-text-danger);
}

.recipe-plan__title {
  margin: 0;
  font-size: var(--text-title-size);
  font-weight: var(--text-title-weight);
  color: var(--editor-text-primary);
}

.recipe-plan__month-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-12);
}

.recipe-plan__month-title {
  font-size: var(--text-body-size);
  font-weight: var(--text-title-weight);
  text-transform: capitalize;
  color: var(--editor-text-primary);
}

.recipe-plan__weekdays,
.recipe-plan__grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: var(--space-4);
}

.recipe-plan__weekdays span {
  text-align: center;
  font-size: var(--text-meta-size);
  color: var(--editor-text-secondary);
}

.recipe-plan__day {
  min-height: 40px;
  border: var(--stroke-1) solid transparent;
  border-radius: var(--radius-8);
  background: transparent;
  font-size: var(--text-meta-size);
  color: var(--editor-text-primary);
  cursor: pointer;
}

.recipe-plan__day--outside,
.recipe-plan__day--past {
  opacity: 0.3;
  cursor: default;
}

.recipe-plan__day--today {
  border-color: var(--editor-border-subtle);
}

.recipe-plan__day--selected {
  background: var(--editor-bg-accent-soft);
  color: var(--editor-text-accent);
}

.recipe-plan__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-8);
}
</style>
