<script setup lang="ts">
import { entryTitle, roleToggleLabel, type MealPlanEntry } from '../meal-plan/meal-plan.ts'
import UiTextButton from './ui/UiTextButton.vue'

defineProps<{
  entry: MealPlanEntry
  label: string
  editable: boolean
  mutating: boolean
  busy: boolean
  dragging: boolean
  compact: boolean
  flat: boolean
  showRoleToggle: boolean
}>()

const emit = defineEmits<{
  remove: []
  'toggle-role': []
  'entry-dragstart': [event: DragEvent]
  'entry-dragend': []
  'entry-dragover': [event: DragEvent]
  'entry-drop': [event: DragEvent]
}>()
</script>

<template>
  <div
    class="slot-entries__item"
    :class="{
      'slot-entries__item--flat': flat,
      'slot-entries__item--compact': compact,
      'slot-entries__item--dragging': dragging,
    }"
  >
    <div
      class="slot-entries__row"
      :draggable="editable && !mutating"
      @dragstart="emit('entry-dragstart', $event)"
      @dragend="emit('entry-dragend')"
      @dragover="emit('entry-dragover', $event)"
      @drop="emit('entry-drop', $event)"
    >
      <span class="slot-entries__title" :title="entryTitle(entry)">{{ label }}</span>
      <button
        v-if="editable"
        class="slot-entries__remove"
        type="button"
        aria-label="Убрать"
        :disabled="mutating || busy"
        @click.stop="emit('remove')"
      >
        ×
      </button>
    </div>
    <slot />
    <UiTextButton
      v-if="showRoleToggle"
      class="slot-entries__role"
      :disabled="mutating || busy"
      @click.stop="emit('toggle-role')"
    >
      {{ roleToggleLabel(entry.role) }}
    </UiTextButton>
  </div>
</template>

<style scoped>
.slot-entries__item {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
}

.slot-entries__item--flat {
  padding: var(--space-8);
  border-radius: var(--radius-8);
  background: var(--editor-bg-field);
}

.slot-entries__item--dragging {
  opacity: 0.45;
}

.slot-entries__row {
  display: flex;
  align-items: center;
  gap: var(--space-8);
  min-width: 0;
}

.slot-entries__row[draggable='true'] {
  cursor: grab;
}

.slot-entries__title {
  flex: 1;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  font-size: var(--text-body-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-body-line);
  color: var(--editor-text-primary);
}

.slot-entries__item--flat .slot-entries__title {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.slot-entries__item--compact .slot-entries__title {
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.slot-entries__remove {
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  margin: 0;
  padding: 0;
  border: none;
  border-radius: var(--radius-4);
  background: transparent;
  color: var(--editor-text-secondary);
  font-size: var(--text-body-size);
  line-height: 1;
  cursor: pointer;
}

.slot-entries__remove:hover:not(:disabled) {
  color: var(--editor-text-accent);
}

.slot-entries__remove:disabled {
  color: var(--editor-text-disabled);
  cursor: default;
}

.slot-entries__role {
  align-self: flex-start;
  padding: 0;
}
</style>
