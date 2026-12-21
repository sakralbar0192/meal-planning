<script setup lang="ts">
import { computed } from 'vue'
import type { FamilyMember } from '../family/family.ts'
import {
  canToggleEntryRole,
  entryLineLabel,
  isMainEntry,
  partitionSlotEntries,
  slotShowsRoleBlocks,
  type MealPlanEntry,
  type MealSlot,
  type ServingMode,
} from '../meal-plan/meal-plan.ts'
import {
  absoluteSideNote,
  compactMainLabel,
  cookLine,
  defaultEaterIds,
  entryKcal,
  equalShareLine,
  nextEaterIds,
  portionsNote,
  shareLine,
  sideLineLabel,
  slotHasEatersMain,
  slotHasPortionsMain,
  tryCalcSlotShares,
  type SlotServingNutrition,
} from '../meal-plan/slot-serving.ts'
import MealPlanSlotEntryRow from './MealPlanSlotEntryRow.vue'
import UiServingMode from './ui/UiServingMode.vue'
import UiStepper from './ui/UiStepper.vue'

const props = withDefaults(
  defineProps<{
    entries: MealPlanEntry[]
    editable: boolean
    mutating: boolean
    busyEntryId: string
    dragEntryId: string
    mealSlot: MealSlot
    compact?: boolean
    emptyText?: string
    familyMembers?: FamilyMember[]
    nutrition?: SlotServingNutrition
  }>(),
  {
    compact: false,
    emptyText: 'Пусто',
    familyMembers: () => [],
    nutrition: () => ({ family: [], recipePortionKcal: {}, recipeServings: {}, products: {} }),
  },
)

const emit = defineEmits<{
  remove: [id: string]
  'toggle-role': [entry: MealPlanEntry]
  'set-serving-mode': [entry: MealPlanEntry, mode: ServingMode]
  'toggle-eater': [entry: MealPlanEntry, memberId: string]
  'change-portions': [entry: MealPlanEntry, portions: number]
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
const servingUi = computed(() => !props.compact)
const shares = computed(() => tryCalcSlotShares(props.entries, props.mealSlot, props.nutrition))
const absoluteNote = computed(() => {
  if (
    !servingUi.value ||
    !slotHasPortionsMain(props.entries) ||
    partitioned.value.sides.length === 0
  ) {
    return ''
  }
  return absoluteSideNote()
})
const equalShare = computed(() => {
  if (
    !servingUi.value ||
    !slotHasEatersMain(props.entries) ||
    partitioned.value.sides.length === 0
  ) {
    return ''
  }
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

function lineLabel(entry: MealPlanEntry): string {
  const base = entryLineLabel(entry, { showMainHint: showMainHint.value })
  if (props.compact) return compactMainLabel(entry, base)
  if (entry.role === 'side') return sideLineLabel(base, entryKcal(entry, props.nutrition))
  return base
}

function showRoleToggle(entry: MealPlanEntry): boolean {
  return props.editable && canToggleEntryRole(entry)
}

function showServing(entry: MealPlanEntry): boolean {
  return servingUi.value && isMainEntry(entry)
}

function portionsNoteText(entry: MealPlanEntry): string {
  if (!isMainEntry(entry) || entry.servingMode !== 'portions' || entry.kind !== 'recipe') return ''
  return portionsNote(entry.portions, props.nutrition.recipeServings[entry.recipe.id] ?? null)
}

function mainShares(entry: MealPlanEntry): { memberId: string; portions: number }[] {
  if (!isMainEntry(entry) || entry.servingMode !== 'eaters') return []
  return shares.value?.mains.find((main) => main.id === entry.id)?.shares ?? []
}

function cookTotal(entry: MealPlanEntry): string {
  if (!isMainEntry(entry) || entry.servingMode !== 'eaters') return ''
  const portions = shares.value?.mains.find((main) => main.id === entry.id)?.portionsToCook
  return portions === undefined ? '' : cookLine(portions)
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
  if (!props.editable || props.mutating) return
  if (mode === 'eaters' && defaultEaterIds(props.familyMembers).length === 0) return
  emit('set-serving-mode', entry, mode)
}

function onToggleEater(entry: MealPlanEntry, memberId: string) {
  if (!props.editable || props.mutating || !isMainEntry(entry) || entry.servingMode !== 'eaters') {
    return
  }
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
      >
        <div v-if="showServing(entry) && isMainEntry(entry)" class="slot-entries__mode">
          <UiServingMode
            :model-value="entry.servingMode"
            :disabled="controlsDisabled(entry)"
            @update:model-value="onServingMode(entry, $event)"
          />
          <template v-if="entry.servingMode === 'portions'">
            <UiStepper
              :value="entry.portions"
              :minus-disabled="entry.portions <= 1"
              :disabled="controlsDisabled(entry)"
              @minus="changePortions(entry, -1)"
              @plus="changePortions(entry, 1)"
            />
            <p v-if="portionsNoteText(entry)" class="slot-entries__note">
              {{ portionsNoteText(entry) }}
            </p>
          </template>
          <div v-if="entry.servingMode === 'eaters'" class="slot-entries__eaters">
            <button
              v-for="member in familyMembers"
              :key="member.id"
              class="slot-entries__chip"
              :class="{ 'slot-entries__chip--selected': eaterSelected(entry, member.id) }"
              type="button"
              :disabled="controlsDisabled(entry)"
              @click.stop="onToggleEater(entry, member.id)"
            >
              {{ member.name }}
            </button>
          </div>
          <div v-if="mainShares(entry).length > 0" class="slot-entries__shares">
            <p v-for="share in mainShares(entry)" :key="share.memberId" class="slot-entries__share">
              {{ shareLine(memberName(share.memberId), share.portions) }}
            </p>
            <p class="slot-entries__cook">{{ cookTotal(entry) }}</p>
          </div>
        </div>
      </MealPlanSlotEntryRow>
      <template v-if="block.key === 'sides'">
        <p v-if="absoluteNote" class="slot-entries__equal">{{ absoluteNote }}</p>
        <p v-if="equalShare" class="slot-entries__equal">{{ equalShare }}</p>
      </template>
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
    >
      <div v-if="showServing(entry) && isMainEntry(entry)" class="slot-entries__mode">
        <UiServingMode
          :model-value="entry.servingMode"
          :disabled="controlsDisabled(entry)"
          @update:model-value="onServingMode(entry, $event)"
        />
        <template v-if="entry.servingMode === 'portions'">
          <UiStepper
            :value="entry.portions"
            :minus-disabled="entry.portions <= 1"
            :disabled="controlsDisabled(entry)"
            @minus="changePortions(entry, -1)"
            @plus="changePortions(entry, 1)"
          />
          <p v-if="portionsNoteText(entry)" class="slot-entries__note">
            {{ portionsNoteText(entry) }}
          </p>
        </template>
        <div v-if="entry.servingMode === 'eaters'" class="slot-entries__eaters">
          <button
            v-for="member in familyMembers"
            :key="member.id"
            class="slot-entries__chip"
            :class="{ 'slot-entries__chip--selected': eaterSelected(entry, member.id) }"
            type="button"
            :disabled="controlsDisabled(entry)"
            @click.stop="onToggleEater(entry, member.id)"
          >
            {{ member.name }}
          </button>
        </div>
        <div v-if="mainShares(entry).length > 0" class="slot-entries__shares">
          <p v-for="share in mainShares(entry)" :key="share.memberId" class="slot-entries__share">
            {{ shareLine(memberName(share.memberId), share.portions) }}
          </p>
          <p class="slot-entries__cook">{{ cookTotal(entry) }}</p>
        </div>
      </div>
    </MealPlanSlotEntryRow>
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

.slot-entries__mode {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  padding-top: var(--space-4);
  min-width: 0;
}

.slot-entries__eaters {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-8);
}

.slot-entries__chip {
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

.slot-entries__chip--selected {
  border-color: var(--editor-border-strong);
  background: var(--editor-bg-accent-soft);
  color: var(--editor-text-accent);
}

.slot-entries__chip:disabled {
  cursor: default;
}

.slot-entries__shares {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.slot-entries__share {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-primary);
}

.slot-entries__note,
.slot-entries__equal {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
}

.slot-entries__cook {
  margin: 0;
  font-size: var(--text-body-size);
  font-weight: var(--text-body-weight);
  line-height: var(--text-body-line);
  color: var(--editor-text-primary);
}
</style>
