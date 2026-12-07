<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppFrame from '../layout/AppFrame.vue'
import { addRecipe, updateRecipe } from '../recipes/recipe-collection.ts'
import {
  DEFAULT_SERVINGS,
  MIN_SERVINGS,
  minutesError,
  parseMinutes,
  stepServings,
  titleError,
} from '../recipes/recipe-form.ts'
import { findRecipe } from '../recipes/recipe.ts'
import type { Recipe } from '../recipes/recipe.ts'
import UiButton from './ui/UiButton.vue'
import UiField from './ui/UiField.vue'
import UiStepper from './ui/UiStepper.vue'

const props = defineProps<{
  id?: string
  recipes?: readonly Recipe[]
}>()

const router = useRouter()

const editing = computed(() => props.id !== undefined)
const recipe = computed(() =>
  props.id && props.recipes ? findRecipe(props.recipes, props.id) : undefined,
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
const submitted = ref(false)
const saving = ref(false)

watch(
  () => recipe.value?.id,
  (id) => {
    const found = recipe.value
    if (!id || !found) return
    title.value = found.title
    description.value = found.description
    servings.value = found.servings
    minutes.value = found.minutes > 0 ? String(found.minutes) : ''
    submitted.value = false
    saving.value = false
  },
  { immediate: true },
)

const nameError = computed(() => (submitted.value ? titleError(title.value) : undefined))
const timeError = computed(() => (submitted.value ? minutesError(minutes.value) : undefined))
const heading = computed(() => (editing.value ? 'Редактирование' : 'Новый рецепт'))
const saveLabel = computed(() => (editing.value ? 'Сохранить' : 'Создать рецепт'))

function close() {
  if (editing.value && props.id) {
    void router.push(`/recipes/${props.id}`)
    return
  }
  void router.push('/')
}

function submit() {
  if (saving.value) return
  submitted.value = true
  if (titleError(title.value) || minutesError(minutes.value)) return
  saving.value = true
  const draft = {
    title: title.value,
    description: description.value,
    servings: servings.value,
    minutes: parseMinutes(minutes.value),
  }
  if (editing.value && props.id) {
    const updated = updateRecipe(props.id, draft)
    if (!updated) {
      saving.value = false
      void router.replace('/')
      return
    }
    void router.push(`/recipes/${updated.id}`)
    return
  }
  const created = addRecipe(draft)
  void router.push(`/recipes/${created.id}`)
}

function changeServings(delta: number) {
  servings.value = stepServings(servings.value, delta)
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
          <UiField
            v-model="title"
            label="Название"
            tone="Display"
            placeholder="Например, паста с томатами"
            :error="nameError"
            :disabled="saving"
          />
          <UiField
            v-model="description"
            label="Описание"
            tone="Body"
            placeholder="Кратко о блюде"
            :disabled="saving"
          />
          <div class="recipe-form__meta">
            <div class="recipe-form__servings">
              <span class="recipe-form__label">Порции</span>
              <UiStepper
                :value="servings"
                :minus-disabled="servings <= MIN_SERVINGS"
                :disabled="saving"
                @minus="changeServings(-1)"
                @plus="changeServings(1)"
              />
            </div>
            <UiField
              v-model="minutes"
              label="Время, мин"
              tone="Body"
              placeholder="например, 35"
              muted
              :error="timeError"
              :disabled="saving"
            />
          </div>
        </div>
        <div class="recipe-form__save" :class="{ 'recipe-form__save--bar': layout === 'phone' }">
          <UiButton type="submit" :loading="saving">{{ saveLabel }}</UiButton>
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

.recipe-form__meta {
  display: flex;
  align-items: stretch;
  gap: var(--space-12);
}

.recipe-form__meta > * {
  flex: 1;
  min-width: 0;
}

.recipe-form__servings {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  padding: var(--space-16);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
}

.recipe-form__label {
  font-size: var(--text-label-size);
  font-weight: var(--text-label-weight);
  line-height: var(--text-label-line);
  letter-spacing: var(--text-label-tracking);
  text-transform: uppercase;
  color: var(--editor-text-secondary);
}

.recipe-form__save {
  margin-top: var(--space-16);
}

.recipe-form__save :deep(.ui-button) {
  width: 100%;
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
