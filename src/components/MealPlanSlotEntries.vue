<script setup lang="ts">
import { computed } from 'vue'
import {
  canToggleEntryRole,
  entryLineLabel,
  partitionSlotEntries,
  slotShowsRoleBlocks,
  type MealPlanEntry,
} from '../meal-plan/meal-plan.ts'
import MealPlanSlotEntryRow from './MealPlanSlotEntryRow.vue'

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
      <MealPlanSlotEntryRow
        v-for="entry in block.entries"
        :key="entry.id"
        :entry="entry"
        :label="lineLabel(entry)"
        :editable="editable"
        :mutating="mutating"
        :busy="busyEntryId === entry.id"
        :dragging="dragEntryId === entry.id"
        :compact="compact"
        :flat="false"
        :show-role-toggle="showRoleToggle(entry)"
        @remove="emit('remove', entry.id)"
        @toggle-role="emit('toggle-role', entry)"
        @entry-dragstart="emit('entry-dragstart', $event, entry)"
        @entry-dragend="emit('entry-dragend')"
        @entry-dragover="emit('entry-dragover', $event)"
        @entry-drop="emit('entry-drop', $event, entry.id)"
      />
    </div>
  </template>

  <template v-else-if="entries.length > 0">
    <MealPlanSlotEntryRow
      v-for="entry in entries"
      :key="entry.id"
      :entry="entry"
      :label="lineLabel(entry)"
      :editable="editable"
      :mutating="mutating"
      :busy="busyEntryId === entry.id"
      :dragging="dragEntryId === entry.id"
      :compact="compact"
      :flat="!compact"
      :show-role-toggle="showRoleToggle(entry)"
      @remove="emit('remove', entry.id)"
      @toggle-role="emit('toggle-role', entry)"
      @entry-dragstart="emit('entry-dragstart', $event, entry)"
      @entry-dragend="emit('entry-dragend')"
      @entry-dragover="emit('entry-dragover', $event)"
      @entry-drop="emit('entry-drop', $event, entry.id)"
    />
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
</style>
