<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppFrame from '../layout/AppFrame.vue'
import {
  isMealSlot,
  MEAL_SLOT_LABELS,
  type MealSlot,
  parseIsoDate,
} from '../meal-plan/meal-plan.ts'
import { addMealPlanEntry, mealPlanState } from '../meal-plan/meal-plan-collection.ts'
import { loadRecipes, recipeCollection } from '../recipes/recipe-collection.ts'
import { timeLabel } from '../recipes/recipe-list.ts'
import UiButton from './ui/UiButton.vue'
import UiSearch from './ui/UiSearch.vue'
import UiTextButton from './ui/UiTextButton.vue'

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
  void loadRecipes({ q: '', page: 1, pageSize: PLAN_RECIPE_PAGE_SIZE }).catch(() => undefined)
})

watch(query, (value) => {
  void loadRecipes({ q: value, page: 1, pageSize: PLAN_RECIPE_PAGE_SIZE }).catch(() => undefined)
})

async function addRecipe(recipeId: string) {
  if (busyId.value) return
  busyId.value = recipeId
  localError.value = ''
  try {
    await addMealPlanEntry({ date: date.value, slot: slot.value, recipeId })
  } catch (error) {
    localError.value = error instanceof Error ? error.message : 'Не удалось добавить'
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
          <li
            v-for="recipe in recipeCollection.items"
            :key="recipe.id"
            class="meal-plan-add__row"
          >
            <div>
              <p class="meal-plan-add__name">{{ recipe.title }}</p>
              <p class="meal-plan-add__meta">{{ timeLabel(recipe.minutes) }}</p>
            </div>
            <UiTextButton :disabled="busyId === recipe.id" @click="addRecipe(recipe.id)">
              Добавить
            </UiTextButton>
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

.meal-plan-add__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-12);
  padding: var(--space-12);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
}

.meal-plan-add__name {
  margin: 0;
  font-size: var(--text-body-size);
  font-weight: var(--text-title-weight);
  color: var(--editor-text-primary);
}

.meal-plan-add__done {
  width: 100%;
}
</style>
