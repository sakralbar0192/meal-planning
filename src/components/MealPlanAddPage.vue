<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppFrame from '../layout/AppFrame.vue'
import {
  canEditPlanDate,
  entryForRecipeInSlot,
  isMealSlot,
  MEAL_SLOT_LABELS,
  type MealSlot,
  parseIsoDate,
} from '../meal-plan/meal-plan.ts'
import {
  addMealPlanEntry,
  loadMealPlan,
  mealPlanState,
  removeMealPlanEntry,
  setSelectedDate,
} from '../meal-plan/meal-plan-collection.ts'
import { loadRecipes, recipeCollection } from '../recipes/recipe-collection.ts'
import { timeLabel } from '../recipes/recipe-list.ts'
import UiButton from './ui/UiButton.vue'
import UiPlanPickRow from './ui/UiPlanPickRow.vue'
import UiSearch from './ui/UiSearch.vue'

const route = useRoute()
const router = useRouter()
const query = ref('')
const busyId = ref('')
const localError = ref('')

const date = computed(() => {
  const raw = typeof route.query.date === 'string' ? route.query.date : ''
  return parseIsoDate(raw) ? raw : mealPlanState.selectedDate
})

const slot = computed<MealSlot>(() => {
  const raw = typeof route.query.slot === 'string' ? route.query.slot : ''
  return isMealSlot(raw) ? raw : 'breakfast'
})

const heading = computed(() => `${MEAL_SLOT_LABELS[slot.value]}`)
const editable = computed(() => canEditPlanDate(date.value))

const PLAN_RECIPE_PAGE_SIZE = 100

const recipesSynced = computed(
  () =>
    recipeCollection.q === query.value &&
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
  setSelectedDate(date.value)
  void loadMealPlan().catch(() => undefined)
  void loadRecipes({ q: '', page: 1, pageSize: PLAN_RECIPE_PAGE_SIZE }).catch(() => undefined)
})

watch(query, (value) => {
  void loadRecipes({ q: value, page: 1, pageSize: PLAN_RECIPE_PAGE_SIZE }).catch(() => undefined)
})

function pickAction(recipeId: string): 'add' | 'remove' {
  return entryForRecipeInSlot(mealPlanState.entries, date.value, slot.value, recipeId)
    ? 'remove'
    : 'add'
}

async function onPickRow(recipeId: string) {
  if (busyId.value || !editable.value) return
  const existing = entryForRecipeInSlot(
    mealPlanState.entries,
    date.value,
    slot.value,
    recipeId,
  )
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

function done() {
  void router.push('/plan')
}
</script>

<template>
  <AppFrame title="Добавить блюда" nav-active="plan" :show-tab-bar="false">
    <template #header>
      <div class="meal-plan-add__bar">
        <button class="meal-plan-add__back" type="button" @click="done">‹ Назад</button>
        <h1 class="meal-plan-add__title">{{ heading }}</h1>
      </div>
    </template>
    <template #default>
      <div class="meal-plan-add">
        <p v-if="!editable" class="meal-plan-add__status">
          Прошедший день только для просмотра
        </p>
        <UiSearch v-model="query" />
        <p
          v-if="localError || mealPlanState.error || recipeCollection.error"
          class="meal-plan-add__error"
        >
          {{ localError || mealPlanState.error || recipeCollection.error }}
        </p>
        <p v-if="showRecipeLoading" class="meal-plan-add__status">Загрузка…</p>
        <p v-else-if="showRecipeEmpty" class="meal-plan-add__status">Ничего не найдено</p>
        <ul v-else-if="recipesSynced" class="meal-plan-add__list">
          <li v-for="recipe in recipeCollection.items" :key="recipe.id">
            <UiPlanPickRow
              :title="recipe.title"
              :meta="timeLabel(recipe.minutes)"
              :action="pickAction(recipe.id)"
              :disabled="!editable || busyId === recipe.id || mealPlanState.mutating"
              @action="onPickRow(recipe.id)"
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
  gap: var(--space-8);
  padding: var(--space-24) var(--space-20) var(--space-16);
}

.meal-plan-add__back {
  align-self: flex-start;
  border: none;
  background: transparent;
  padding: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  color: var(--editor-text-secondary);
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
  gap: var(--space-16);
}

.meal-plan-add__status,
.meal-plan-add__error,
.meal-plan-add__meta {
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
  gap: var(--space-8);
}

.meal-plan-add__done {
  width: 100%;
}
</style>
