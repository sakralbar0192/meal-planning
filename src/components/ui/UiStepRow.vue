<script setup lang="ts">
withDefaults(
  defineProps<{
    number: number
    text: string
    selectable?: boolean
    disabled?: boolean
  }>(),
  {
    selectable: false,
    disabled: false,
  },
)

defineEmits<{
  select: []
}>()
</script>

<template>
  <button
    v-if="selectable"
    class="ui-step-row ui-step-row--selectable"
    type="button"
    :disabled="disabled"
    @click="$emit('select')"
  >
    <span class="ui-step-row__badge">{{ number }}</span>
    <span class="ui-step-row__text">{{ text }}</span>
  </button>
  <div v-else class="ui-step-row">
    <span class="ui-step-row__badge">{{ number }}</span>
    <span class="ui-step-row__text">{{ text }}</span>
  </div>
</template>

<style scoped>
.ui-step-row {
  display: flex;
  align-items: flex-start;
  gap: var(--space-12);
}

.ui-step-row--selectable {
  width: 100%;
  padding: 0;
  border: var(--stroke-2) solid transparent;
  border-radius: var(--radius-4);
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.ui-step-row--selectable:hover:not(:disabled) .ui-step-row__text {
  color: var(--editor-text-accent);
}

.ui-step-row--selectable:focus-visible {
  border-color: var(--editor-border-strong);
}

.ui-step-row--selectable:disabled {
  cursor: not-allowed;
}

.ui-step-row--selectable:disabled .ui-step-row__text {
  color: var(--editor-text-disabled);
}

.ui-step-row__badge {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: var(--radius-4);
  background: var(--editor-bg-accent);
  font-size: var(--text-label-size);
  font-weight: var(--text-label-weight);
  line-height: var(--text-label-line);
  letter-spacing: var(--text-label-tracking);
  color: var(--editor-text-inverse);
}

.ui-step-row__text {
  flex: 1;
  min-width: 0;
  font-size: var(--text-body-size);
  font-weight: var(--text-body-weight);
  line-height: var(--text-body-line);
  color: var(--editor-text-primary);
}
</style>
