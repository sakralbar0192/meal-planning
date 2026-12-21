<script setup lang="ts">
import type { FamilyMember } from '../family/family.ts'
import {
  canEditPlanSlot,
  entriesForSlot,
  MEAL_SLOT_LABELS,
  MEAL_SLOTS,
  type MealPlanEntry,
  type MealSlot,
  type ServingMode,
} from '../meal-plan/meal-plan.ts'
import {
  SLOT_WARNING_TITLE,
  slotGoalsLine,
  slotHasEatersMain,
  slotWarningDetail,
  tryCalcSlotShares,
  type SlotServingNutrition,
} from '../meal-plan/slot-serving.ts'
import MealPlanSlotEntries from './MealPlanSlotEntries.vue'
import UiTextButton from './ui/UiTextButton.vue'

const props = defineProps<{
  selectedDate: string
  now: Date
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
  'change-portions': [entry: MealPlanEntry, portions: number]
  'entry-dragstart': [event: DragEvent, entry: MealPlanEntry, date: string]
  'entry-dragend': []
  'entry-dragover': [event: DragEvent, date: string, slot: MealSlot]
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

function warningDetail(slot: MealSlot): string {
  const result = tryCalcSlotShares(slotEntries(slot), slot, props.nutrition)
  if (!result?.warning) return ''
  return slotWarningDetail(result.members, props.familyMembers)
}

function slotEditable(slot: MealSlot): boolean {
  return canEditPlanSlot(props.selectedDate, slot, props.now)
}
</script>

<template>
  <div class="meal-plan__day-slots">
    <section
      v-for="slot in MEAL_SLOTS"
      :key="slot"
      class="meal-plan__slot-card"
      :class="{
        'meal-plan__slot-card--past': !slotEditable(slot),
        'meal-plan__slot-card--drop': dropTargetKey === slotKey(selectedDate, slot),
      }"
      @dragover="emit('slot-dragover', $event, selectedDate, slot)"
      @dragleave="emit('slot-dragleave', $event, selectedDate, slot)"
      @drop="emit('slot-drop', $event, selectedDate, slot)"
    >
      <div class="meal-plan__slot-head">
        <h2 class="meal-plan__slot-title">{{ MEAL_SLOT_LABELS[slot] }}</h2>
        <UiTextButton v-if="slotEditable(slot)" @click="emit('open-add', slot)">
          + Добавить
        </UiTextButton>
      </div>
      <p v-if="goalsLine(slot)" class="meal-plan__slot-goals">{{ goalsLine(slot) }}</p>
      <div v-if="warningDetail(slot)" class="meal-plan__slot-warning">
        <p class="meal-plan__slot-warning-title">{{ SLOT_WARNING_TITLE }}</p>
        <p class="meal-plan__slot-warning-detail">{{ warningDetail(slot) }}</p>
      </div>
      <MealPlanSlotEntries
        :entries="slotEntries(slot)"
        :editable="slotEditable(slot)"
        :mutating="mutating"
        :busy-entry-id="busyEntryId"
        :drag-entry-id="dragEntryId"
        :meal-slot="slot"
        :family-members="familyMembers"
        :nutrition="nutrition"
        :empty-text="slotEditable(slot) ? 'Пусто' : 'Прошедший день'"
        @remove="emit('remove', $event, selectedDate)"
        @toggle-role="emit('toggle-role', $event)"
        @set-serving-mode="(entry, mode) => emit('set-serving-mode', entry, mode)"
        @toggle-eater="(entry, memberId) => emit('toggle-eater', entry, memberId)"
        @change-portions="(entry, portions) => emit('change-portions', entry, portions)"
        @entry-dragstart="(event, entry) => emit('entry-dragstart', event, entry, selectedDate)"
        @entry-dragend="emit('entry-dragend')"
        @entry-dragover="emit('entry-dragover', $event, selectedDate, slot)"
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

.meal-plan__slot-warning {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-12);
  border-radius: var(--radius-8);
  background: var(--editor-bg-danger-soft);
}

.meal-plan__slot-warning-title,
.meal-plan__slot-warning-detail {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
}

.meal-plan__slot-warning-title {
  color: var(--editor-text-primary);
}

.meal-plan__slot-warning-detail {
  color: var(--editor-text-secondary);
}

.meal-plan__slot-card--drop {
  border-color: var(--editor-border-strong);
  background: var(--editor-bg-accent-soft);
}
</style>
