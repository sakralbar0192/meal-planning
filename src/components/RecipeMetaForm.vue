<script setup lang="ts">
import { MIN_SERVINGS, stepServings } from '../recipes/recipe-form.ts'
import UiField from './ui/UiField.vue'
import UiStepper from './ui/UiStepper.vue'

const title = defineModel<string>('title', { required: true })
const description = defineModel<string>('description', { required: true })
const servings = defineModel<number>('servings', { required: true })
const minutes = defineModel<string>('minutes', { required: true })

defineProps<{
  titleError?: string
  minutesError?: string
  disabled?: boolean
}>()

function changeServings(delta: number) {
  servings.value = stepServings(servings.value, delta)
}
</script>

<template>
  <div class="recipe-meta-form">
    <UiField
      v-model="title"
      label="Название"
      tone="Display"
      placeholder="Например, паста с томатами"
      grow
      :error="titleError"
      :disabled="disabled"
    />
    <UiField
      v-model="description"
      label="Описание"
      tone="Body"
      placeholder="Кратко о блюде"
      grow
      :disabled="disabled"
    />
    <div class="recipe-meta-form__meta">
      <div class="recipe-meta-form__servings">
        <span class="recipe-meta-form__label">Порции</span>
        <UiStepper
          :value="servings"
          :minus-disabled="servings <= MIN_SERVINGS"
          :disabled="disabled"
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
        digits
        :error="minutesError"
        :disabled="disabled"
      />
    </div>
  </div>
</template>

<style scoped>
.recipe-meta-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-16);
}

.recipe-meta-form__meta {
  display: flex;
  align-items: stretch;
  gap: var(--space-12);
}

.recipe-meta-form__meta > * {
  flex: 1;
  min-width: 0;
}

.recipe-meta-form__servings {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  padding: var(--space-16);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
}

.recipe-meta-form__label {
  font-size: var(--text-label-size);
  font-weight: var(--text-label-weight);
  line-height: var(--text-label-line);
  letter-spacing: var(--text-label-tracking);
  text-transform: uppercase;
  color: var(--editor-text-secondary);
}
</style>
