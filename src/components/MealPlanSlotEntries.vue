<script setup lang="ts">
import { computed } from 'vue'
import {
  canToggleEntryRole,
  entryLineLabel,
  entryTitle,
  partitionSlotEntries,
  roleToggleLabel,
  slotShowsRoleBlocks,
  type MealPlanEntry,
} from '../meal-plan/meal-plan.ts'
import UiTextButton from './ui/UiTextButton.vue'

const props = withDefaults(
  defineProps<{
    entries: MealPlanEntry[]
    editable: boolean
    mutating: boolean
    busyEntryId: string
    dragEntryId: string
    compact?: boolean
    emptyText?: string
  }>(),
  {
    compact: false,
    emptyText: 'Пусто',
  },
)

const emit = defineEmits<{
  remove: [id: string]
  'toggle-role': [entry: MealPlanEntry]
  'entry-dragstart': [event: DragEvent, entry: MealPlanEntry]
  'entry-dragend': []
  'entry-dragover': [event: DragEvent]
  'entry-drop': [event: DragEvent, beforeEntryId: string]
}>()

const partitioned = computed(() => partitionSlotEntries(props.entries))
const showBlocks = computed(() =>
  slotShowsRoleBlocks(partitioned.value.mains, partitioned.value.sides),
)
const showMainHint = computed(() => !showBlocks.value)
const roleBlocks = computed(() => [
  { key: 'mains', label: 'Основные', entries: partitioned.value.mains },
  { key: 'sides', label: 'Дополнения', entries: partitioned.value.sides },
])

function lineLabel(entry: MealPlanEntry): string {
  return entryLineLabel(entry, { showMainHint: showMainHint.value })
}

function showRoleToggle(entry: MealPlanEntry): boolean {
  return props.editable && canToggleEntryRole(entry)
}
</script>

<template>
  <p v-if="entries.length === 0 && emptyText" class="slot-entries__empty">{{ emptyText }}</p>

  <template v-else-if="showBlocks">
    <div
      v-for="block in roleBlocks"
      :key="block.key"
      class="slot-entries__block"
      :class="{ 'slot-entries__block--compact': compact }"
    >
      <p class="slot-entries__block-label">{{ block.label }}</p>
      <div
        v-for="entry in block.entries"
        :key="entry.id"
        class="slot-entries__item"
        :class="{
          'slot-entries__item--compact': compact,
          'slot-entries__item--dragging': dragEntryId === entry.id,
        }"
      >
        <div
          class="slot-entries__row"
          :draggable="editable && !mutating"
          @dragstart="emit('entry-dragstart', $event, entry)"
          @dragend="emit('entry-dragend')"
          @dragover="emit('entry-dragover', $event)"
          @drop="emit('entry-drop', $event, entry.id)"
        >
          <span class="slot-entries__title" :title="entryTitle(entry)">{{ lineLabel(entry) }}</span>
          <button
            v-if="editable"
            class="slot-entries__remove"
            type="button"
            aria-label="Убрать"
            :disabled="mutating || busyEntryId === entry.id"
            @click.stop="emit('remove', entry.id)"
          >
            ×
          </button>
        </div>
        <UiTextButton
          v-if="showRoleToggle(entry)"
          class="slot-entries__role"
          :disabled="mutating || busyEntryId === entry.id"
          @click.stop="emit('toggle-role', entry)"
        >
          {{ roleToggleLabel(entry.role) }}
        </UiTextButton>
      </div>
    </div>
  </template>

  <template v-else-if="entries.length > 0">
    <div
      v-for="entry in entries"
      :key="entry.id"
      class="slot-entries__item"
      :class="{
        'slot-entries__item--flat': !compact,
        'slot-entries__item--compact': compact,
        'slot-entries__item--dragging': dragEntryId === entry.id,
      }"
    >
      <div
        class="slot-entries__row"
        :draggable="editable && !mutating"
        @dragstart="emit('entry-dragstart', $event, entry)"
        @dragend="emit('entry-dragend')"
        @dragover="emit('entry-dragover', $event)"
        @drop="emit('entry-drop', $event, entry.id)"
      >
        <span class="slot-entries__title" :title="entryTitle(entry)">{{ lineLabel(entry) }}</span>
        <button
          v-if="editable"
          class="slot-entries__remove"
          type="button"
          aria-label="Убрать"
          :disabled="mutating || busyEntryId === entry.id"
          @click.stop="emit('remove', entry.id)"
        >
          ×
        </button>
      </div>
      <UiTextButton
        v-if="showRoleToggle(entry)"
        class="slot-entries__role"
        :disabled="mutating || busyEntryId === entry.id"
        @click.stop="emit('toggle-role', entry)"
      >
        {{ roleToggleLabel(entry.role) }}
      </UiTextButton>
    </div>
  </template>
</template>

<style scoped>
.slot-entries__empty {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
}

.slot-entries__block {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
  padding: var(--space-8);
  border-radius: var(--radius-8);
  background: var(--editor-bg-field);
}

.slot-entries__block--compact {
  padding: var(--space-4);
  border-radius: var(--radius-4);
}

.slot-entries__block-label {
  margin: 0;
  font-size: var(--text-label-size);
  font-weight: var(--text-label-weight);
  line-height: var(--text-label-line);
  letter-spacing: var(--text-label-tracking);
  color: var(--editor-text-secondary);
}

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
