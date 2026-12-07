<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'Primary' | 'Danger' | 'DangerSoft' | 'Muted'
    type?: 'button' | 'submit' | 'reset'
    disabled?: boolean
    loading?: boolean
  }>(),
  {
    variant: 'Primary',
    type: 'button',
    disabled: false,
    loading: false,
  },
)
</script>

<template>
  <button
    class="ui-button"
    :class="[`ui-button--${variant}`, { 'ui-button--loading': loading }]"
    :type="type"
    :disabled="disabled || loading"
    :aria-busy="loading || undefined"
  >
    <slot />
  </button>
</template>

<style scoped>
.ui-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-16);
  border: var(--stroke-2) solid transparent;
  border-radius: var(--radius-12);
  font-size: var(--text-button-size);
  font-weight: var(--text-button-weight);
  line-height: var(--text-button-line);
  white-space: nowrap;
}

.ui-button:focus-visible {
  border-color: var(--editor-border-strong);
}

.ui-button:disabled:not(.ui-button--loading) {
  background: var(--editor-bg-disabled);
  color: var(--editor-text-disabled);
  cursor: not-allowed;
}

.ui-button--loading {
  cursor: wait;
}

.ui-button--Primary {
  background: var(--editor-bg-accent);
  color: var(--editor-text-inverse);
}

.ui-button--Primary:hover:not(:disabled) {
  background: var(--editor-bg-accent-hover);
}

.ui-button--Primary:active:not(:disabled) {
  background: var(--editor-bg-accent-active);
}

.ui-button--Danger {
  background: var(--editor-bg-danger);
  color: var(--editor-text-inverse);
}

.ui-button--Danger:hover:not(:disabled) {
  background: var(--editor-bg-danger-hover);
}

.ui-button--Danger:active:not(:disabled) {
  background: var(--editor-bg-danger-active);
}

.ui-button--DangerSoft {
  background: var(--editor-bg-danger-soft);
  color: var(--editor-text-danger);
}

.ui-button--DangerSoft:hover:not(:disabled) {
  background: var(--editor-bg-danger-soft-hover);
}

.ui-button--DangerSoft:active:not(:disabled) {
  background: var(--editor-bg-danger-soft-active);
}

.ui-button--Muted {
  background: var(--editor-bg-muted);
  color: var(--editor-text-primary);
}

.ui-button--Muted:hover:not(:disabled) {
  background: var(--editor-bg-muted-hover);
}

.ui-button--Muted:active:not(:disabled) {
  background: var(--editor-bg-muted-active);
}
</style>
