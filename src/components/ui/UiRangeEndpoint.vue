<script setup lang="ts">
withDefaults(
  defineProps<{
    label: string
    dateLabel: string
    slotLabel?: string
    active?: boolean
    disabled?: boolean
  }>(),
  {
    slotLabel: '',
    active: false,
    disabled: false,
  },
)

const emit = defineEmits<{
  click: []
}>()
</script>

<template>
  <button
    class="ui-range-endpoint"
    :class="{ 'ui-range-endpoint--active': active }"
    type="button"
    :disabled="disabled"
    @click="emit('click')"
  >
    <span class="ui-range-endpoint__label">{{ label }}</span>
    <span class="ui-range-endpoint__date">{{ dateLabel }}</span>
    <span v-if="slotLabel" class="ui-range-endpoint__slot">{{ slotLabel }}</span>
  </button>
</template>

<style scoped>
.ui-range-endpoint {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
  padding: var(--space-16);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
  text-align: left;
  cursor: pointer;
}

.ui-range-endpoint:hover:not(:disabled) {
  border-color: var(--editor-border-strong);
  background: var(--editor-bg-surface-hover);
}

.ui-range-endpoint:focus-visible {
  border-color: var(--editor-border-strong);
  border-width: var(--stroke-2);
  padding: calc(var(--space-16) - 1px);
  outline: none;
}

.ui-range-endpoint--active {
  border-color: var(--editor-border-strong);
  background: var(--editor-bg-accent-soft);
}

.ui-range-endpoint__label {
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-accent);
}

.ui-range-endpoint__date {
  font-size: var(--text-title-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-title-line);
  color: var(--editor-text-primary);
}

.ui-range-endpoint__slot {
  font-size: var(--text-body-size);
  font-weight: var(--text-body-weight);
  line-height: var(--text-body-line);
  color: var(--editor-text-secondary);
}

.ui-range-endpoint:disabled {
  opacity: 0.6;
  cursor: default;
}
</style>
