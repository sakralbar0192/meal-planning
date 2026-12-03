<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    meta: string
    layout?: 'Row' | 'Tile' | 'Panel'
    disabled?: boolean
  }>(),
  {
    layout: 'Row',
    disabled: false,
  },
)

defineEmits<{
  click: []
}>()
</script>

<template>
  <button
    class="ui-recipe-card"
    :class="`ui-recipe-card--${layout}`"
    type="button"
    :disabled="disabled"
    @click="$emit('click')"
  >
    <span class="ui-recipe-card__content">
      <span class="ui-recipe-card__title-row">
        <span class="ui-recipe-card__title">{{ title }}</span>
        <span class="ui-recipe-card__chevron" aria-hidden="true">›</span>
      </span>
      <span class="ui-recipe-card__meta">{{ meta }}</span>
    </span>
  </button>
</template>

<style scoped>
.ui-recipe-card {
  display: block;
  width: 100%;
  text-align: left;
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
  box-shadow: var(--shadow-lift);
}

.ui-recipe-card:hover:not(:disabled) {
  background: var(--editor-bg-surface-hover);
}

.ui-recipe-card:active:not(:disabled) {
  background: var(--editor-bg-surface-active);
}

.ui-recipe-card:focus-visible {
  border-width: var(--stroke-2);
  border-color: var(--editor-border-strong);
}

.ui-recipe-card:disabled {
  border-color: var(--editor-border-disabled);
  background: var(--editor-bg-disabled);
  cursor: not-allowed;
}

.ui-recipe-card:disabled .ui-recipe-card__title,
.ui-recipe-card:disabled .ui-recipe-card__chevron,
.ui-recipe-card:disabled .ui-recipe-card__meta {
  color: var(--editor-text-disabled);
}

.ui-recipe-card--Row {
  padding: var(--space-16);
}

.ui-recipe-card--Tile {
  padding: var(--space-20);
}

.ui-recipe-card--Panel {
  padding: var(--space-16);
}

.ui-recipe-card:focus-visible.ui-recipe-card--Row,
.ui-recipe-card:focus-visible.ui-recipe-card--Panel {
  padding: calc(var(--space-16) - 1px);
}

.ui-recipe-card:focus-visible.ui-recipe-card--Tile {
  padding: calc(var(--space-20) - 1px);
}

.ui-recipe-card__content {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
}

.ui-recipe-card__title-row {
  display: flex;
  align-items: flex-start;
  gap: var(--space-12);
}

.ui-recipe-card__title {
  flex: 1;
  min-width: 0;
  font-size: var(--text-title-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-title-line);
  color: var(--editor-text-primary);
}

.ui-recipe-card__chevron {
  flex-shrink: 0;
  font-size: var(--text-display-size);
  font-weight: var(--text-display-weight);
  line-height: var(--text-display-line);
  color: var(--editor-text-placeholder);
}

.ui-recipe-card__meta {
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
}
</style>
