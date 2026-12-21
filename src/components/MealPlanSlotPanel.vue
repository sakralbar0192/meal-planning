<script setup lang="ts">
import { computed } from 'vue'
import type { FamilyMember } from '../family/family.ts'
import {
  entriesForSlot,
  entryLineLabel,
  entryTitle,
  isMainEntry,
  MEAL_SLOT_LABELS,
  partitionSlotEntries,
  type MealPlanEntry,
  type MealSlot,
  type ServingMode,
} from '../meal-plan/meal-plan.ts'
import {
  absoluteSideNote,
  cookLine,
  defaultEaterIds,
  entryKcal,
  equalShareLine,
  nextEaterIds,
  panelShareLine,
  portionsNote,
  shareLine,
  sideLineLabel,
  slotHasEatersMain,
  slotHasPortionsMain,
  SLOT_WARNING_TITLE,
  slotWarningDetail,
  tryCalcSlotShares,
  type SlotServingNutrition,
} from '../meal-plan/slot-serving.ts'
import UiServingMode from './ui/UiServingMode.vue'
import UiStepper from './ui/UiStepper.vue'

const props = defineProps<{
  selectedDate: string
  selectedSlot: MealSlot
  editable: boolean
  mutating: boolean
  busyEntryId: string
  entries: MealPlanEntry[]
  familyMembers: FamilyMember[]
  nutrition: SlotServingNutrition
}>()

const emit = defineEmits<{
  'set-serving-mode': [entry: MealPlanEntry, mode: ServingMode]
  'toggle-eater': [entry: MealPlanEntry, memberId: string]
  'change-portions': [entry: MealPlanEntry, portions: number]
}>()

const slotEntries = computed(() =>
  entriesForSlot(props.entries, props.selectedDate, props.selectedSlot),
)
const partitioned = computed(() => partitionSlotEntries(slotEntries.value))
const shares = computed(() =>
  tryCalcSlotShares(slotEntries.value, props.selectedSlot, props.nutrition),
)
const title = computed(() => {
  const slotLabel = MEAL_SLOT_LABELS[props.selectedSlot]
  if (partitioned.value.mains.length === 1) {
    return `${slotLabel} · ${entryTitle(partitioned.value.mains[0]!)}`
  }
  if (partitioned.value.mains.length === 2) return `${slotLabel} · два основных`
  return slotLabel
})
const subtitle = computed(() =>
  partitioned.value.mains.length > 1 ? 'Режим на каждую позицию' : 'Основное · режим на позицию',
)
const warningDetail = computed(() => {
  if (!shares.value?.warning) return ''
  return slotWarningDetail(shares.value.members, props.familyMembers)
})
const absoluteNote = computed(() => {
  if (!slotHasPortionsMain(slotEntries.value) || partitioned.value.sides.length === 0) return ''
  return absoluteSideNote(true)
})
const equalShare = computed(() => {
  if (!slotHasEatersMain(slotEntries.value) || partitioned.value.sides.length === 0) return ''
  const each = shares.value?.sidesKcalEach
  return each === null || each === undefined
    ? ''
    : equalShareLine(each, Boolean(shares.value?.warning))
})
const familyIds = computed(() => props.familyMembers.map((member) => member.id))
const memberName = computed(() => {
  const names = new Map(props.familyMembers.map((member) => [member.id, member.name]))
  return (id: string) => names.get(id) ?? id
})

function sideLabel(entry: MealPlanEntry): string {
  return sideLineLabel(entryLineLabel(entry), entryKcal(entry, props.nutrition))
}

function portionsNoteText(entry: MealPlanEntry): string {
  if (!isMainEntry(entry) || entry.servingMode !== 'portions' || entry.kind !== 'recipe') return ''
  return portionsNote(entry.portions, props.nutrition.recipeServings[entry.recipe.id] ?? null)
}

function mainShares(entry: MealPlanEntry): { memberId: string; portions: number }[] {
  if (!isMainEntry(entry) || entry.servingMode !== 'eaters') return []
  return shares.value?.mains.find((main) => main.id === entry.id)?.shares ?? []
}

function cookTotal(entry: MealPlanEntry): number | undefined {
  if (!isMainEntry(entry) || entry.servingMode !== 'eaters') return undefined
  return shares.value?.mains.find((main) => main.id === entry.id)?.portionsToCook
}

function eaterSelected(entry: MealPlanEntry, memberId: string): boolean {
  return (
    isMainEntry(entry) && entry.servingMode === 'eaters' && entry.eaterMemberIds.includes(memberId)
  )
}

function controlsDisabled(entry: MealPlanEntry): boolean {
  return !props.editable || props.mutating || props.busyEntryId === entry.id
}

function onServingMode(entry: MealPlanEntry, mode: ServingMode) {
  if (controlsDisabled(entry)) return
  if (mode === 'eaters' && defaultEaterIds(props.familyMembers).length === 0) return
  emit('set-serving-mode', entry, mode)
}

function onToggleEater(entry: MealPlanEntry, memberId: string) {
  if (controlsDisabled(entry) || !isMainEntry(entry) || entry.servingMode !== 'eaters') return
  if (nextEaterIds(entry.eaterMemberIds, memberId, familyIds.value) === null) return
  emit('toggle-eater', entry, memberId)
}

function changePortions(entry: MealPlanEntry, delta: number) {
  if (controlsDisabled(entry) || !isMainEntry(entry) || entry.servingMode !== 'portions') return
  const next = entry.portions + delta
  if (!Number.isInteger(next) || next < 1) return
  emit('change-portions', entry, next)
}
</script>

<template>
  <aside class="meal-plan__slot-panel">
    <h2 class="meal-plan__slot-panel-title">{{ title }}</h2>
    <p class="meal-plan__slot-panel-subtitle">{{ subtitle }}</p>

    <div v-if="warningDetail" class="meal-plan__slot-panel-warning">
      <p class="meal-plan__slot-panel-warning-title">{{ SLOT_WARNING_TITLE }}</p>
      <p class="meal-plan__slot-panel-warning-detail">{{ warningDetail }}</p>
    </div>

    <div v-for="entry in partitioned.mains" :key="entry.id" class="meal-plan__slot-panel-main">
      <p v-if="partitioned.mains.length > 1" class="meal-plan__slot-panel-dish">
        {{ entryTitle(entry) }}
      </p>
      <UiServingMode
        v-if="isMainEntry(entry)"
        :model-value="entry.servingMode"
        :disabled="controlsDisabled(entry)"
        @update:model-value="onServingMode(entry, $event)"
      />
      <template v-if="isMainEntry(entry) && entry.servingMode === 'portions'">
        <UiStepper
          :value="entry.portions"
          :minus-disabled="entry.portions <= 1"
          :disabled="controlsDisabled(entry)"
          @minus="changePortions(entry, -1)"
          @plus="changePortions(entry, 1)"
        />
        <p v-if="portionsNoteText(entry)" class="meal-plan__slot-panel-note">
          {{ portionsNoteText(entry) }}
        </p>
      </template>
      <div
        v-if="isMainEntry(entry) && entry.servingMode === 'eaters'"
        class="meal-plan__slot-panel-eaters"
      >
        <button
          v-for="member in familyMembers"
          :key="member.id"
          class="meal-plan__slot-panel-chip"
          :class="{ 'meal-plan__slot-panel-chip--selected': eaterSelected(entry, member.id) }"
          type="button"
          :disabled="controlsDisabled(entry)"
          @click="onToggleEater(entry, member.id)"
        >
          {{ member.name }}
        </button>
      </div>
      <div v-if="mainShares(entry).length > 0" class="meal-plan__slot-panel-block">
        <template v-if="partitioned.mains.length > 1">
          <p
            v-for="share in mainShares(entry)"
            :key="share.memberId"
            class="meal-plan__slot-panel-share"
          >
            {{
              panelShareLine(
                memberName(share.memberId),
                share.portions,
                cookTotal(entry) ?? share.portions,
              )
            }}
          </p>
        </template>
        <template v-else>
          <p
            v-for="share in mainShares(entry)"
            :key="share.memberId"
            class="meal-plan__slot-panel-share"
          >
            {{ shareLine(memberName(share.memberId), share.portions) }}
          </p>
          <p class="meal-plan__slot-panel-cook">{{ cookLine(cookTotal(entry) ?? 0) }}</p>
        </template>
      </div>
    </div>

    <div v-if="partitioned.sides.length > 0" class="meal-plan__slot-panel-block">
      <p class="meal-plan__slot-panel-sides-label">Дополнения</p>
      <p v-for="entry in partitioned.sides" :key="entry.id" class="meal-plan__slot-panel-side">
        {{ sideLabel(entry) }}
      </p>
      <p v-if="absoluteNote" class="meal-plan__slot-panel-equal">{{ absoluteNote }}</p>
      <p v-if="equalShare" class="meal-plan__slot-panel-equal">{{ equalShare }}</p>
    </div>
  </aside>
</template>

<style scoped>
.meal-plan__slot-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
  width: 260px;
  flex-shrink: 0;
  padding: var(--space-16);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  background: var(--editor-bg-surface);
}

.meal-plan__slot-panel-title {
  margin: 0;
  font-size: var(--text-title-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-title-line);
  color: var(--editor-text-primary);
}

.meal-plan__slot-panel-subtitle,
.meal-plan__slot-panel-sides-label,
.meal-plan__slot-panel-equal,
.meal-plan__slot-panel-note,
.meal-plan__slot-panel-warning-detail {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
}

.meal-plan__slot-panel-warning {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-12);
  border-radius: var(--radius-8);
  background: var(--editor-bg-danger-soft);
}

.meal-plan__slot-panel-warning-title {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-primary);
}

.meal-plan__slot-panel-main {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
}

.meal-plan__slot-panel-dish {
  margin: 0;
  font-size: var(--text-body-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-body-line);
  color: var(--editor-text-primary);
}

.meal-plan__slot-panel-eaters {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-8);
}

.meal-plan__slot-panel-chip {
  padding: var(--space-8) var(--space-12);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
  font-size: var(--text-body-size);
  font-weight: var(--text-body-weight);
  line-height: var(--text-body-line);
  color: var(--editor-text-primary);
  cursor: pointer;
}

.meal-plan__slot-panel-chip--selected {
  border-color: var(--editor-border-strong);
  background: var(--editor-bg-accent-soft);
  color: var(--editor-text-accent);
}

.meal-plan__slot-panel-chip:disabled {
  cursor: default;
}

.meal-plan__slot-panel-block {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-12);
  border-radius: var(--radius-8);
  background: var(--editor-bg-field);
}

.meal-plan__slot-panel-share,
.meal-plan__slot-panel-cook,
.meal-plan__slot-panel-side {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-primary);
}
</style>
