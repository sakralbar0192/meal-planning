<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    meta?: string
    action: 'add' | 'remove'
    disabled?: boolean
    dragging?: boolean
    draggable?: boolean
  }>(),
  {
    meta: '',
    disabled: false,
    dragging: false,
    draggable: false,
  },
)

const emit = defineEmits<{
  action: []
  dragstart: [event: DragEvent]
  dragend: [event: DragEvent]
}>()
</script>

<template>
  <div
    class="ui-plan-pick-row"
    :class="{
      'ui-plan-pick-row--remove': action === 'remove',
      'ui-plan-pick-row--dragging': dragging,
      'ui-plan-pick-row--draggable': draggable && action === 'add' && !disabled,
    }"
    :draggable="draggable && action === 'add' && !disabled"
    @dragstart="emit('dragstart', $event)"
    @dragend="emit('dragend', $event)"
  >
    <div class="ui-plan-pick-row__text">
      <p class="ui-plan-pick-row__title">{{ title }}</p>
      <p v-if="meta" class="ui-plan-pick-row__meta">{{ meta }}</p>
    </div>
    <button
      class="ui-plan-pick-row__btn"
      type="button"
      :disabled="disabled"
      :aria-label="action === 'add' ? 'Добавить' : 'Убрать'"
      @click.stop="emit('action')"
    >
      {{ action === 'add' ? '+' : '−' }}
    </button>
  </div>
</template>

<style scoped>
.ui-plan-pick-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-12);
  padding: var(--space-12);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
}

.ui-plan-pick-row--remove {
  opacity: 0.55;
  background: var(--editor-bg-field);
}

.ui-plan-pick-row--dragging {
  opacity: 0.4;
}

.ui-plan-pick-row--draggable {
  cursor: grab;
}

.ui-plan-pick-row--draggable:active {
  cursor: grabbing;
}

.ui-plan-pick-row__text {
  min-width: 0;
}

.ui-plan-pick-row__title {
  margin: 0;
  font-size: var(--text-body-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-body-line);
  color: var(--editor-text-primary);
}

.ui-plan-pick-row__meta {
  margin: var(--space-4) 0 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
}

.ui-plan-pick-row__btn {
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-8);
  background: var(--editor-bg-surface);
  color: var(--editor-text-accent);
  font-size: var(--text-title-size);
  line-height: 1;
  cursor: pointer;
}

.ui-plan-pick-row__btn:hover:not(:disabled) {
  background: var(--editor-bg-surface-hover);
}

.ui-plan-pick-row__btn:disabled {
  color: var(--editor-text-disabled);
  cursor: default;
}
</style>
