<script setup lang="ts">
withDefaults(
  defineProps<{
    label?: string
    prevDisabled?: boolean
    nextDisabled?: boolean
  }>(),
  {
    label: '',
    prevDisabled: false,
    nextDisabled: false,
  },
)

const emit = defineEmits<{
  prev: []
  next: []
}>()
</script>

<template>
  <div class="ui-week-nav">
    <button
      class="ui-week-nav__btn"
      type="button"
      aria-label="Предыдущий период"
      :disabled="prevDisabled"
      @click="emit('prev')"
    >
      ‹
    </button>
    <span v-if="label" class="ui-week-nav__label">{{ label }}</span>
    <button
      class="ui-week-nav__btn"
      type="button"
      aria-label="Следующий период"
      :disabled="nextDisabled"
      @click="emit('next')"
    >
      ›
    </button>
  </div>
</template>

<style scoped>
.ui-week-nav {
  display: inline-flex;
  align-items: center;
  gap: var(--space-8);
}

.ui-week-nav__label {
  min-width: 7.5rem;
  text-align: center;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
  text-transform: capitalize;
}

.ui-week-nav__btn {
  width: 32px;
  height: 32px;
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-8);
  background: var(--editor-bg-surface);
  color: var(--editor-text-primary);
  font-size: var(--text-title-size);
  line-height: 1;
  cursor: pointer;
}

.ui-week-nav__btn:hover:not(:disabled) {
  background: var(--editor-bg-surface-hover);
}

.ui-week-nav__btn:disabled {
  color: var(--editor-text-disabled);
  cursor: default;
}
</style>
