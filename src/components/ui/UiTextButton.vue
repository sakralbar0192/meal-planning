<script setup lang="ts">
withDefaults(
  defineProps<{
    type?: 'button' | 'submit' | 'reset'
    disabled?: boolean
  }>(),
  {
    type: 'button',
    disabled: false,
  },
)
</script>

<template>
  <button class="ui-text-button" :type="type" :disabled="disabled">
    <slot />
  </button>
</template>

<style scoped>
.ui-text-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-4);
  border: var(--stroke-2) solid transparent;
  border-radius: var(--radius-4);
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-accent);
  white-space: nowrap;
}

.ui-text-button:hover:not(:disabled) {
  color: var(--editor-text-accent-hover);
}

.ui-text-button:active:not(:disabled) {
  color: var(--editor-text-accent-active);
}

.ui-text-button:focus-visible {
  border-color: var(--editor-border-strong);
}

.ui-text-button:disabled {
  color: var(--editor-text-disabled);
  cursor: not-allowed;
}
</style>
