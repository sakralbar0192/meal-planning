<script setup lang="ts">
import type { ServingMode } from '../../meal-plan/meal-plan.ts'

defineProps<{
  modelValue: ServingMode
  disabled?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: ServingMode]
}>()
</script>

<template>
  <div class="ui-serving-mode" role="group" aria-label="Режим подачи">
    <button
      class="ui-serving-mode__btn"
      :class="{ 'ui-serving-mode__btn--active': modelValue === 'portions' }"
      type="button"
      :disabled="disabled"
      @click="emit('update:modelValue', 'portions')"
    >
      Порции
    </button>
    <button
      class="ui-serving-mode__btn"
      :class="{ 'ui-serving-mode__btn--active': modelValue === 'eaters' }"
      type="button"
      :disabled="disabled"
      @click="emit('update:modelValue', 'eaters')"
    >
      Едоки
    </button>
  </div>
</template>

<style scoped>
.ui-serving-mode {
  display: inline-flex;
  gap: 2px;
  padding: 2px;
  border-radius: var(--radius-12);
  background: var(--editor-bg-muted);
}

.ui-serving-mode__btn {
  padding: 6px var(--space-12);
  border: none;
  border-radius: var(--radius-8);
  background: transparent;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
  cursor: pointer;
}

.ui-serving-mode__btn--active {
  background: var(--editor-bg-surface);
  color: var(--editor-text-primary);
}

.ui-serving-mode__btn:disabled {
  cursor: default;
  color: var(--editor-text-disabled);
}
</style>
