<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppFrame from '../layout/AppFrame.vue'
import { addRecipe, updateRecipe } from '../recipes/recipe-collection.ts'
import {
  DEFAULT_SERVINGS,
  cloneIngredients,
  cloneSteps,
  ingredientsError,
  mergeNameSuggestions,
  mergeUnitSuggestions,
  minutesError,
  parseMinutes,
  stepsError,
  titleError,
} from '../recipes/recipe-form.ts'
import type { Ingredient, Recipe, Step } from '../recipes/recipe.ts'
import {
  getRecipe,
  listIngredientNames,
  listUnits,
  RecipesApiError,
} from '../recipes/recipes-api.ts'
import RecipeIngredientsForm from './RecipeIngredientsForm.vue'
import RecipeMetaForm from './RecipeMetaForm.vue'
import RecipeStepsForm from './RecipeStepsForm.vue'
import UiButton from './ui/UiButton.vue'

const SAVE_ERROR_TEXT = 'Не удалось сохранить. Попробуйте ещё раз.'

const props = defineProps<{
  id?: string
}>()

const router = useRouter()

const editing = computed(() => props.id !== undefined)
const recipe = ref<Recipe | null>(null)
const loading = ref(false)
const loadError = ref('')

const title = ref('')
const description = ref('')
const servings = ref(DEFAULT_SERVINGS)
const minutes = ref('')
const ingredients = ref<Ingredient[]>([])
const steps = ref<Step[]>([])
const ingredientsForm = ref<{
  flushForSubmit: () => boolean | Promise<boolean>
  resetPanel: () => void
  ensureStartAdd: () => void
} | null>(null)
const stepsForm = ref<{ flushForSubmit: () => boolean; resetPanel: () => void } | null>(null)
const submitted = ref(false)
const saving = ref(false)
const saveError = ref('')

const remoteNames = ref<string[]>([])
const remoteUnits = ref<string[]>([])

let bootstrapSequence = 0

watch(
  () => props.id,
  (id) => {
    void bootstrap(id)
  },
  { immediate: true },
)

async function bootstrap(id: string | undefined) {
  const sequence = ++bootstrapSequence
  loading.value = true
  loadError.value = ''
  saveError.value = ''
  submitted.value = false
  saving.value = false
  ingredientsForm.value?.resetPanel()
  stepsForm.value?.resetPanel()

  const suggestPromise = loadSuggestions()

  if (!id) {
    recipe.value = null
    title.value = ''
    description.value = ''
    servings.value = DEFAULT_SERVINGS
    minutes.value = ''
    ingredients.value = []
    steps.value = []
    if (sequence === bootstrapSequence) loading.value = false
    await suggestPromise
    if (sequence !== bootstrapSequence) return
    void nextTick(() => ingredientsForm.value?.ensureStartAdd())
    return
  }

  try {
    const loaded = await getRecipe(id)
    if (sequence !== bootstrapSequence) return
    recipe.value = loaded
    title.value = loaded.title
    description.value = loaded.description
    servings.value = loaded.servings
    minutes.value = loaded.minutes > 0 ? String(loaded.minutes) : ''
    ingredients.value = cloneIngredients(loaded.ingredients)
    steps.value = cloneSteps(loaded.steps)
  } catch (error) {
    if (sequence !== bootstrapSequence) return
    if (error instanceof RecipesApiError && error.status === 404) {
      void router.replace('/')
      return
    }
    loadError.value = error instanceof Error ? error.message : 'Не удалось загрузить рецепт'
    recipe.value = null
  } finally {
    if (sequence === bootstrapSequence) loading.value = false
    await suggestPromise
  }
}

async function loadSuggestions() {
  const [namesResult, unitsResult] = await Promise.allSettled([listIngredientNames(), listUnits()])
  remoteNames.value = namesResult.status === 'fulfilled' ? namesResult.value : []
  remoteUnits.value = unitsResult.status === 'fulfilled' ? unitsResult.value : []
}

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
const nameSuggestions = computed(() => mergeNameSuggestions(remoteNames.value, ingredients.value))
const unitSuggestions = computed(() => mergeUnitSuggestions(remoteUnits.value, ingredients.value))
const showForm = computed(() => !editing.value || recipe.value !== null)

function close() {
  if (editing.value && props.id) {
    void router.push(`/recipes/${props.id}`)
    return
  }
  void router.push('/')
}

async function submit() {
  if (saving.value || loading.value) return
  saveError.value = ''
  if ((await ingredientsForm.value?.flushForSubmit()) === false) return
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
  try {
    if (editing.value && props.id) {
      const updated = await updateRecipe(props.id, draft)
      void router.push(`/recipes/${updated.id}`)
      return
    }
    const created = await addRecipe(draft)
    void router.push(`/recipes/${created.id}`)
  } catch (error) {
    saving.value = false
    saveError.value = error instanceof Error && error.message ? error.message : SAVE_ERROR_TEXT
  }
}
</script>

<template>
  <AppFrame title="" nav-active="recipes" :show-tab-bar="false">
    <template #header="{ layout }">
      <div class="recipe-form__bar" :class="`recipe-form__bar--${layout}`">
        <button class="recipe-form__close" type="button" @click="close">Закрыть</button>
        <h1 class="recipe-form__heading">{{ heading }}</h1>
        <button
          class="recipe-form__done"
          type="button"
          :disabled="saving || loading || !showForm"
          @click="submit"
        >
          Готово
        </button>
      </div>
    </template>
    <template #default="{ layout }">
      <p v-if="loading" class="recipe-form__status">Загрузка…</p>
      <p v-else-if="loadError" class="recipe-form__save-error">{{ loadError }}</p>
      <form
        v-else-if="showForm"
        class="recipe-form"
        :class="`recipe-form--${layout}`"
        @submit.prevent="submit"
      >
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

.recipe-form__status {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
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
