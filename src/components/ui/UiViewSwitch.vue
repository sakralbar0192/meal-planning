<script setup lang="ts">
import type { PlanView } from '../../meal-plan/meal-plan.ts'

defineProps<{
  modelValue: PlanView
  disabled?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: PlanView]
}>()
</script>

<template>
  <div class="ui-view-switch" role="group" aria-label="Вид плана">
    <button
      class="ui-view-switch__btn"
      :class="{ 'ui-view-switch__btn--active': modelValue === 'week' }"
      type="button"
      :disabled="disabled"
      @click="emit('update:modelValue', 'week')"
    >
      Неделя
    </button>
    <button
      class="ui-view-switch__btn"
      :class="{ 'ui-view-switch__btn--active': modelValue === 'month' }"
      type="button"
      :disabled="disabled"
      @click="emit('update:modelValue', 'month')"
    >
      Месяц
    </button>
  </div>
</template>

<style scoped>
.ui-view-switch {
  display: inline-flex;
  padding: var(--space-4);
  border-radius: var(--radius-8);
  background: var(--editor-bg-muted);
}

.ui-view-switch__btn {
  padding: var(--space-8) var(--space-12);
  border: none;
  border-radius: var(--radius-4);
  background: transparent;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
  cursor: pointer;
}

.ui-view-switch__btn--active {
  background: var(--editor-bg-surface);
  color: var(--editor-text-accent);
  box-shadow: var(--shadow-lift);
}

.ui-view-switch__btn:disabled {
  cursor: default;
  color: var(--editor-text-disabled);
}
</style>
