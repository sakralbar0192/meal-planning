<script setup lang="ts">
import {
  canEditPlanSlot,
  entriesForSlot,
  isPastDate,
  MEAL_SLOT_LABELS,
  MEAL_SLOTS,
  parseIsoDate,
  type MealPlanEntry,
  type MealSlot,
  WEEKDAY_LABELS,
} from '../meal-plan/meal-plan.ts'
import MealPlanSlotEntries from './MealPlanSlotEntries.vue'

const props = defineProps<{
  weekDays: string[]
  selectedDate: string
  now: Date
  selectedSlot: MealSlot
  entries: MealPlanEntry[]
  dropTargetKey: string
  busyEntryId: string
  dragEntryId: string
  mutating: boolean
}>()

const emit = defineEmits<{
  'select-day': [isoDate: string]
  'select-day-slot': [isoDate: string, slot: MealSlot]
  'slot-dragover': [event: DragEvent, date: string, slot: MealSlot]
  'slot-dragleave': [event: DragEvent, date: string, slot: MealSlot]
  'slot-drop': [event: DragEvent, date: string, slot: MealSlot]
  remove: [id: string, date: string]
  'toggle-role': [entry: MealPlanEntry]
  'entry-dragstart': [event: DragEvent, entry: MealPlanEntry, date: string]
  'entry-dragend': []
  'entry-dragover': [event: DragEvent, date: string, slot: MealSlot]
  'entry-drop': [event: DragEvent, date: string, slot: MealSlot, beforeEntryId: string]
}>()

function dayNumber(isoDate: string): string {
  const date = parseIsoDate(isoDate)
  return date ? String(date.getDate()) : ''
}

function isSelected(isoDate: string): boolean {
  return isoDate === props.selectedDate
}

function slotKey(date: string, slot: MealSlot): string {
  return `${date}:${slot}`
}
</script>

<template>
  <div class="meal-plan__week-grid">
    <div
      v-for="(iso, dayIndex) in weekDays"
      :key="iso"
      class="meal-plan__day-col"
      :class="{
        'meal-plan__day-col--selected': isSelected(iso),
        'meal-plan__day-col--past': isPastDate(iso),
      }"
    >
      <button class="meal-plan__day-head" type="button" @click="emit('select-day', iso)">
        <span>{{ WEEKDAY_LABELS[dayIndex] }}</span>
        <strong>{{ dayNumber(iso) }}</strong>
      </button>
      <div
        v-for="slot in MEAL_SLOTS"
        :key="`${iso}-${slot}`"
        class="meal-plan__slot"
        :class="{
          'meal-plan__slot--active': isSelected(iso) && selectedSlot === slot,
          'meal-plan__slot--drop': dropTargetKey === slotKey(iso, slot),
          'meal-plan__slot--past': !canEditPlanSlot(iso, slot, now),
        }"
        @click="emit('select-day-slot', iso, slot)"
        @dragover="emit('slot-dragover', $event, iso, slot)"
        @dragleave="emit('slot-dragleave', $event, iso, slot)"
        @drop="emit('slot-drop', $event, iso, slot)"
      >
        <div class="meal-plan__slot-head">
          <span>{{ MEAL_SLOT_LABELS[slot] }}</span>
        </div>
        <MealPlanSlotEntries
          :entries="entriesForSlot(entries, iso, slot)"
          :editable="canEditPlanSlot(iso, slot, now)"
          :mutating="mutating"
          :busy-entry-id="busyEntryId"
          :drag-entry-id="dragEntryId"
          :meal-slot="slot"
          compact
          empty-text=""
          @remove="emit('remove', $event, iso)"
          @toggle-role="emit('toggle-role', $event)"
          @entry-dragstart="(event, entry) => emit('entry-dragstart', event, entry, iso)"
          @entry-dragend="emit('entry-dragend')"
          @entry-dragover="emit('entry-dragover', $event, iso, slot)"
          @entry-drop="(event, beforeId) => emit('entry-drop', event, iso, slot, beforeId)"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.meal-plan__week-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: var(--space-8);
  flex: 1;
  min-width: 0;
}

.meal-plan__day-col {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  min-width: 0;
}

.meal-plan__day-col--selected .meal-plan__day-head {
  background: var(--editor-bg-accent-soft);
  color: var(--editor-text-accent);
}

.meal-plan__day-col--past {
  opacity: 0.55;
}

.meal-plan__day-head {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-8);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-8);
  background: var(--editor-bg-surface);
  cursor: pointer;
}

.meal-plan__slot {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  min-width: 0;
  padding: var(--space-12);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
}

.meal-plan__slot--past {
  opacity: 0.55;
}

.meal-plan__slot-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-8);
}

.meal-plan__slot--active {
  border-color: var(--editor-border-strong);
}

.meal-plan__slot--drop {
  border-color: var(--editor-border-strong);
  background: var(--editor-bg-accent-soft);
}
</style>
