<script setup lang="ts">
import type { FamilyMember } from '../family/family.ts'
import {
  entriesForSlot,
  MEAL_SLOT_LABELS,
  MEAL_SLOTS,
  type MealPlanEntry,
  type MealSlot,
  type ServingMode,
} from '../meal-plan/meal-plan.ts'
import {
  slotGoalsLine,
  slotHasEatersMain,
  type SlotServingNutrition,
} from '../meal-plan/slot-serving.ts'
import MealPlanSlotEntries from './MealPlanSlotEntries.vue'
import UiTextButton from './ui/UiTextButton.vue'

const props = defineProps<{
  selectedDate: string
  selectedEditable: boolean
  dayEntries: MealPlanEntry[]
  dropTargetKey: string
  busyEntryId: string
  dragEntryId: string
  mutating: boolean
  showSlotGoals: boolean
  familyMembers: FamilyMember[]
  nutrition: SlotServingNutrition
}>()

const emit = defineEmits<{
  'open-add': [slot: MealSlot]
  'slot-dragover': [event: DragEvent, date: string, slot: MealSlot]
  'slot-dragleave': [event: DragEvent, date: string, slot: MealSlot]
  'slot-drop': [event: DragEvent, date: string, slot: MealSlot]
  remove: [id: string, date: string]
  'toggle-role': [entry: MealPlanEntry]
  'set-serving-mode': [entry: MealPlanEntry, mode: ServingMode]
  'toggle-eater': [entry: MealPlanEntry, memberId: string]
  'entry-dragstart': [event: DragEvent, entry: MealPlanEntry, date: string]
  'entry-dragend': []
  'entry-dragover': [event: DragEvent, date: string]
  'entry-drop': [event: DragEvent, date: string, slot: MealSlot, beforeEntryId: string]
}>()

function slotKey(date: string, slot: MealSlot): string {
  return `${date}:${slot}`
}

function slotEntries(slot: MealSlot): MealPlanEntry[] {
  return entriesForSlot(props.dayEntries, props.selectedDate, slot)
}

function goalsLine(slot: MealSlot): string {
  if (!props.showSlotGoals) return ''
  const entries = slotEntries(slot)
  if (!slotHasEatersMain(entries)) return ''
  return slotGoalsLine(props.familyMembers, slot)
}
</script>

<template>
  <div class="meal-plan__day-slots">
    <section
      v-for="slot in MEAL_SLOTS"
      :key="slot"
      class="meal-plan__slot-card"
      :class="{
        'meal-plan__slot-card--past': !selectedEditable,
        'meal-plan__slot-card--drop': dropTargetKey === slotKey(selectedDate, slot),
      }"
      @dragover="emit('slot-dragover', $event, selectedDate, slot)"
      @dragleave="emit('slot-dragleave', $event, selectedDate, slot)"
      @drop="emit('slot-drop', $event, selectedDate, slot)"
    >
      <div class="meal-plan__slot-head">
        <h2 class="meal-plan__slot-title">{{ MEAL_SLOT_LABELS[slot] }}</h2>
        <UiTextButton v-if="selectedEditable" @click="emit('open-add', slot)">
          + Добавить
        </UiTextButton>
      </div>
      <p v-if="goalsLine(slot)" class="meal-plan__slot-goals">{{ goalsLine(slot) }}</p>
      <MealPlanSlotEntries
        :entries="slotEntries(slot)"
        :editable="selectedEditable"
        :mutating="mutating"
        :busy-entry-id="busyEntryId"
        :drag-entry-id="dragEntryId"
        :meal-slot="slot"
        :family-members="familyMembers"
        :nutrition="nutrition"
        :empty-text="selectedEditable ? 'Пусто' : 'Прошедший день'"
        @remove="emit('remove', $event, selectedDate)"
        @toggle-role="emit('toggle-role', $event)"
        @set-serving-mode="(entry, mode) => emit('set-serving-mode', entry, mode)"
        @toggle-eater="(entry, memberId) => emit('toggle-eater', entry, memberId)"
        @entry-dragstart="(event, entry) => emit('entry-dragstart', event, entry, selectedDate)"
        @entry-dragend="emit('entry-dragend')"
        @entry-dragover="emit('entry-dragover', $event, selectedDate)"
        @entry-drop="(event, beforeId) => emit('entry-drop', event, selectedDate, slot, beforeId)"
      />
    </section>
  </div>
</template>

<style scoped>
.meal-plan__day-slots {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
}

.meal-plan__slot-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  min-width: 0;
  padding: var(--space-12);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
}

.meal-plan__slot-card--past {
  opacity: 0.55;
}

.meal-plan__slot-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-8);
}

.meal-plan__slot-title {
  margin: 0;
  font-size: var(--text-body-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-body-line);
  color: var(--editor-text-primary);
}

.meal-plan__slot-goals {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
}

.meal-plan__slot-card--drop {
  border-color: var(--editor-border-strong);
  background: var(--editor-bg-accent-soft);
}
</style>
