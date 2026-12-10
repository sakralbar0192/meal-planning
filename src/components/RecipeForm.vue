<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppFrame from '../layout/AppFrame.vue'
import { addRecipe, recipeCollection, updateRecipe } from '../recipes/recipe-collection.ts'
import {
  DEFAULT_SERVINGS,
  cloneIngredients,
  cloneSteps,
  ingredientsError,
  minutesError,
  parseMinutes,
  stepsError,
  titleError,
  uniqueIngredientNames,
  uniqueUnits,
} from '../recipes/recipe-form.ts'
import { findRecipe } from '../recipes/recipe.ts'
import type { Ingredient, Recipe, Step } from '../recipes/recipe.ts'
import RecipeIngredientsForm from './RecipeIngredientsForm.vue'
import RecipeMetaForm from './RecipeMetaForm.vue'
import RecipeStepsForm from './RecipeStepsForm.vue'
import UiButton from './ui/UiButton.vue'

const SAVE_ERROR_TEXT = 'Не удалось сохранить. Попробуйте ещё раз.'

const props = defineProps<{
  id?: string
  recipes?: readonly Recipe[]
}>()

const router = useRouter()

const editing = computed(() => props.id !== undefined)
const recipeSource = computed(() => props.recipes ?? recipeCollection)
const recipe = computed(() =>
  props.id ? findRecipe(recipeSource.value, props.id) : undefined,
)

watch(
  () => [editing.value, recipe.value] as const,
  ([isEditing, found]) => {
    if (isEditing && !found) void router.replace('/')
  },
  { immediate: true },
)

const title = ref('')
const description = ref('')
const servings = ref(DEFAULT_SERVINGS)
const minutes = ref('')
const ingredients = ref<Ingredient[]>([])
const steps = ref<Step[]>([])
const ingredientsForm = ref<{
  flushForSubmit: () => boolean
  resetPanel: () => void
  ensureStartAdd: () => void
} | null>(null)
const stepsForm = ref<{ flushForSubmit: () => boolean; resetPanel: () => void } | null>(null)
const submitted = ref(false)
const saving = ref(false)
const saveError = ref('')

watch(
  () => recipe.value?.id,
  (id) => {
    const found = recipe.value
    ingredientsForm.value?.resetPanel()
    stepsForm.value?.resetPanel()
    submitted.value = false
    saving.value = false
    saveError.value = ''
    if (!id || !found) {
      title.value = ''
      description.value = ''
      servings.value = DEFAULT_SERVINGS
      minutes.value = ''
      ingredients.value = []
      steps.value = []
      void nextTick(() => ingredientsForm.value?.ensureStartAdd())
      return
    }
    title.value = found.title
    description.value = found.description
    servings.value = found.servings
    minutes.value = found.minutes > 0 ? String(found.minutes) : ''
    ingredients.value = cloneIngredients(found.ingredients)
    steps.value = cloneSteps(found.steps)
  },
  { immediate: true },
)

const nameError = computed(() => (submitted.value ? titleError(title.value) : undefined))
const timeError = computed(() => (submitted.value ? minutesError(minutes.value) : undefined))
const listIngredientsError = computed(() =>
  submitted.value ? ingredientsError(ingredients.value) : undefined,
)
const listStepsError = computed(() => (submitted.value ? stepsError(steps.value) : undefined))
const heading = computed(() => (editing.value ? 'Редактирование' : 'Новый рецепт'))
const saveLabel = computed(() => {
  if (saving.value) return 'Сохранение…'
  return editing.value ? 'Сохранить' : 'Создать рецепт'
})
const nameSuggestions = computed(() =>
  uniqueIngredientNames(recipeSource.value, ingredients.value),
)
const unitSuggestions = computed(() => uniqueUnits(recipeSource.value, undefined, ingredients.value))

function close() {
  if (editing.value && props.id) {
    void router.push(`/recipes/${props.id}`)
    return
  }
  void router.push('/')
}

function submit() {
  if (saving.value) return
  saveError.value = ''
  if (ingredientsForm.value?.flushForSubmit() === false) return
  if (stepsForm.value?.flushForSubmit() === false) return
  submitted.value = true
  if (
    titleError(title.value) ||
    minutesError(minutes.value) ||
    ingredientsError(ingredients.value) ||
    stepsError(steps.value)
  ) {
    return
  }
  saving.value = true
  const draft = {
    title: title.value,
    description: description.value,
    servings: servings.value,
    minutes: parseMinutes(minutes.value),
    ingredients: ingredients.value,
    steps: steps.value,
  }
  if (editing.value && props.id) {
    const updated = updateRecipe(props.id, draft)
    if (!updated) {
      saving.value = false
      saveError.value = SAVE_ERROR_TEXT
      return
    }
    void router.push(`/recipes/${updated.id}`)
    return
  }
  const created = addRecipe(draft)
  void router.push(`/recipes/${created.id}`)
}
</script>

<template>
  <AppFrame v-if="!editing || recipe" title="">
    <template #header="{ layout }">
      <div class="recipe-form__bar" :class="`recipe-form__bar--${layout}`">
        <button class="recipe-form__close" type="button" @click="close">Закрыть</button>
        <h1 class="recipe-form__heading">{{ heading }}</h1>
        <button class="recipe-form__done" type="button" :disabled="saving" @click="submit">
          Готово
        </button>
      </div>
    </template>
    <template #default="{ layout }">
      <form class="recipe-form" :class="`recipe-form--${layout}`" @submit.prevent="submit">
        <div class="recipe-form__fields">
          <RecipeMetaForm
            v-model:title="title"
            v-model:description="description"
            v-model:servings="servings"
            v-model:minutes="minutes"
            :title-error="nameError"
            :minutes-error="timeError"
            :disabled="saving"
          />
          <RecipeIngredientsForm
            ref="ingredientsForm"
            v-model="ingredients"
            :error="listIngredientsError"
            :disabled="saving"
            :start-with-add="!editing"
            :name-suggestions="nameSuggestions"
            :unit-suggestions="unitSuggestions"
          />
          <RecipeStepsForm
            ref="stepsForm"
            v-model="steps"
            :error="listStepsError"
            :disabled="saving"
          />
        </div>
        <div class="recipe-form__save" :class="{ 'recipe-form__save--bar': layout === 'phone' }">
          <UiButton type="submit" :loading="saving">{{ saveLabel }}</UiButton>
          <p v-if="saveError" class="recipe-form__save-error">{{ saveError }}</p>
        </div>
      </form>
    </template>
  </AppFrame>
</template>

<style scoped>
.recipe-form__bar {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: var(--space-12);
}

.recipe-form__bar--phone {
  padding: var(--space-16) var(--space-20);
}

.recipe-form__bar--tablet {
  padding: var(--space-16) var(--space-32);
}

.recipe-form__bar--desktop {
  width: 100%;
  max-width: 560px;
  margin-inline: auto;
}

.recipe-form--tablet,
.recipe-form--desktop {
  width: 100%;
  max-width: 560px;
  margin-inline: auto;
}

.recipe-form__close,
.recipe-form__done {
  border: var(--stroke-2) solid transparent;
  border-radius: var(--radius-4);
}

.recipe-form__close {
  justify-self: start;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
}

.recipe-form__done {
  justify-self: end;
  font-size: var(--text-button-size);
  font-weight: var(--text-button-weight);
  line-height: var(--text-button-line);
  color: var(--editor-text-accent);
}

.recipe-form__done:hover:not(:disabled) {
  color: var(--editor-text-accent-hover);
}

.recipe-form__done:active:not(:disabled) {
  color: var(--editor-text-accent-active);
}

.recipe-form__done:disabled {
  color: var(--editor-text-disabled);
  cursor: not-allowed;
}

.recipe-form__close:focus-visible,
.recipe-form__done:focus-visible {
  border-color: var(--editor-border-strong);
}

.recipe-form__heading {
  margin: 0;
  font-size: var(--text-title-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-title-line);
  color: var(--editor-text-primary);
}

.recipe-form__fields {
  display: flex;
  flex-direction: column;
  gap: var(--space-16);
}

.recipe-form__save {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  margin-top: var(--space-16);
}

.recipe-form__save :deep(.ui-button) {
  width: 100%;
}

.recipe-form__save-error {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-danger);
}

.recipe-form__save--bar {
  margin-top: var(--space-24);
  margin-inline: calc(var(--space-20) * -1);
  margin-bottom: calc(var(--space-20) * -1);
  padding: var(--space-20);
  border-top: var(--stroke-1) solid var(--editor-border-subtle);
  background: var(--editor-bg-surface);
}
</style>
