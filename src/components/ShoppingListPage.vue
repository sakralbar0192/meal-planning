<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppFrame from '../layout/AppFrame.vue'
import {
  canEditPlanSlot,
  formatIsoDate,
  isPastDate,
  MEAL_SLOT_LABELS,
  MEAL_SLOTS,
  monthGrid,
  monthTitle,
  parseIsoDate,
  shiftMonth,
  type MealSlot,
  WEEKDAY_LABELS,
} from '../meal-plan/meal-plan.ts'
import {
  formatEndpointLabel,
  groupShoppingItemsByCategory,
  isEmptyShoppingList,
  isEndDateDisabled,
  isEndSlotDisabled,
  isStartDateDisabled,
  slotLabel,
} from '../shopping-list/shopping-list.ts'
import {
  applyPeriodFromQuery,
  commitPickerSelection,
  loadShoppingList,
  setPickerAnchor,
  setPickerDate,
  setPickerSlot,
  setShoppingView,
  shoppingListState,
  todayIso,
  toggleShoppingItem,
} from '../shopping-list/shopping-list-collection.ts'
import UiButton from './ui/UiButton.vue'
import UiRangeEndpoint from './ui/UiRangeEndpoint.vue'
import UiShoppingRow from './ui/UiShoppingRow.vue'
import UiSlotChip from './ui/UiSlotChip.vue'
import UiTextButton from './ui/UiTextButton.vue'
import UiWeekNav from './ui/UiWeekNav.vue'

const route = useRoute()
const router = useRouter()

const pickerAnchor = computed(() => parseIsoDate(shoppingListState.pickerAnchor) ?? new Date())
const monthCells = computed(() => monthGrid(pickerAnchor.value, now.value))
const monthLabel = computed(() => monthTitle(pickerAnchor.value))
const listEmpty = computed(() => isEmptyShoppingList(shoppingListState.items))
const itemSections = computed(() => groupShoppingItemsByCategory(shoppingListState.items))
const now = ref(new Date())
const today = computed(() => todayIso(now.value))
const pickerTitle = computed(() =>
  shoppingListState.view === 'pick-from' ? 'С какого слота' : 'До какого слота',
)

const monthPrevDisabled = computed(() => {
  const anchor = pickerAnchor.value
  const prevMonthEnd = new Date(anchor.getFullYear(), anchor.getMonth(), 0)
  if (shoppingListState.view === 'pick-from') {
    return formatIsoDate(prevMonthEnd) < today.value
  }
  return formatIsoDate(prevMonthEnd) < shoppingListState.from
})

let clockId = 0

onMounted(() => {
  syncFromRoute()
  void reloadAndSyncQuery()
  clockId = window.setInterval(() => {
    now.value = new Date()
  }, 30_000)
})

onUnmounted(() => {
  window.clearInterval(clockId)
})

watch(
  () =>
    [
      String(route.query.from ?? ''),
      String(route.query.to ?? ''),
      String(route.query.fromSlot ?? ''),
      String(route.query.toSlot ?? ''),
    ].join(':'),
  (key, previous) => {
    if (key === previous) return
    const from = typeof route.query.from === 'string' ? route.query.from : ''
    const to = typeof route.query.to === 'string' ? route.query.to : ''
    const fromSlot = typeof route.query.fromSlot === 'string' ? route.query.fromSlot : ''
    const toSlot = typeof route.query.toSlot === 'string' ? route.query.toSlot : ''
    if (
      from === shoppingListState.from &&
      to === shoppingListState.to &&
      fromSlot === shoppingListState.fromSlot &&
      toSlot === shoppingListState.toSlot
    ) {
      return
    }
    syncFromRoute()
    void loadShoppingList().catch(() => undefined)
  },
)

async function reloadAndSyncQuery() {
  await loadShoppingList().catch(() => undefined)
  if (
    route.query.from === shoppingListState.from &&
    route.query.to === shoppingListState.to &&
    route.query.fromSlot === shoppingListState.fromSlot &&
    route.query.toSlot === shoppingListState.toSlot
  ) {
    return
  }
  await router.replace({
    path: '/shopping',
    query: {
      from: shoppingListState.from,
      to: shoppingListState.to,
      fromSlot: shoppingListState.fromSlot,
      toSlot: shoppingListState.toSlot,
    },
  })
}

function syncFromRoute() {
  const from = typeof route.query.from === 'string' ? route.query.from : null
  const to = typeof route.query.to === 'string' ? route.query.to : null
  const fromSlot = typeof route.query.fromSlot === 'string' ? route.query.fromSlot : null
  const toSlot = typeof route.query.toSlot === 'string' ? route.query.toSlot : null
  applyPeriodFromQuery(from, to, fromSlot, toSlot)
}

function openFromPicker() {
  setShoppingView('pick-from')
  ensureOpenPickerSlot()
}

function openToPicker() {
  setShoppingView('pick-to')
  ensureOpenPickerSlot()
}

function ensureOpenPickerSlot() {
  if (!slotChipDisabled(shoppingListState.pickerSlot)) return
  const next = MEAL_SLOTS.find((slot) => !slotChipDisabled(slot))
  if (next) setPickerSlot(next)
}

function closePicker() {
  setShoppingView('list')
}

function goPrevMonth() {
  if (monthPrevDisabled.value) return
  setPickerAnchor(formatIsoDate(shiftMonth(pickerAnchor.value, -1)))
}

function goNextMonth() {
  setPickerAnchor(formatIsoDate(shiftMonth(pickerAnchor.value, 1)))
}

function cellDisabled(isoDate: string, inMonth: boolean): boolean {
  if (!inMonth) return true
  if (shoppingListState.view === 'pick-from') {
    return isStartDateDisabled(isoDate, today.value)
  }
  return isEndDateDisabled(isoDate, shoppingListState.from)
}

function cellSelected(isoDate: string): boolean {
  return isoDate === shoppingListState.pickerDate
}

function selectPickerDate(isoDate: string, inMonth: boolean) {
  if (cellDisabled(isoDate, inMonth)) return
  setPickerDate(isoDate)
  if (slotChipDisabled(shoppingListState.pickerSlot)) {
    const next = MEAL_SLOTS.find((slot) => !slotChipDisabled(slot))
    if (next) setPickerSlot(next)
  }
}

function slotChipDisabled(slot: MealSlot): boolean {
  if (!canEditPlanSlot(shoppingListState.pickerDate, slot, now.value)) return true
  if (shoppingListState.view !== 'pick-to') return false
  return isEndSlotDisabled(
    shoppingListState.pickerDate,
    slot,
    shoppingListState.from,
    shoppingListState.fromSlot,
  )
}

function selectSlot(slot: MealSlot) {
  if (slotChipDisabled(slot)) return
  setPickerSlot(slot)
}

async function confirmPicker() {
  commitPickerSelection()
  await reloadAndSyncQuery()
}

async function onToggle(id: string, checked: boolean) {
  try {
    await toggleShoppingItem(id, checked)
  } catch {
    // error in state
  }
}
</script>

<template>
  <AppFrame title="Покупки" nav-active="shopping">
    <template #default="{ layout }">
      <div class="shopping-list" :class="`shopping-list--${layout}`">
        <template v-if="shoppingListState.view === 'list'">
          <div class="shopping-list__range">
            <UiRangeEndpoint
              label="С"
              :date-label="formatEndpointLabel(shoppingListState.from)"
              :slot-label="slotLabel(shoppingListState.fromSlot)"
              :disabled="shoppingListState.loading"
              @click="openFromPicker"
            />
            <UiRangeEndpoint
              label="До"
              :date-label="formatEndpointLabel(shoppingListState.to)"
              :slot-label="slotLabel(shoppingListState.toSlot)"
              :disabled="shoppingListState.loading"
              @click="openToPicker"
            />
          </div>

          <div class="shopping-list__hint">
            <p>
              Только слоты до дедлайна · список живой: смена рецепта пересчитает количества (вверх
              до целых шт/г/мл)
            </p>
            <p>Пример: картофель 1.2 → 2 шт; молоко 250.1 → 251 мл</p>
          </div>

          <p
            v-if="shoppingListState.loading && shoppingListState.items.length === 0"
            class="shopping-list__status"
          >
            Загрузка…
          </p>
          <p v-if="shoppingListState.error" class="shopping-list__error">
            {{ shoppingListState.error }}
          </p>

          <p
            v-if="listEmpty && !shoppingListState.loading && !shoppingListState.error"
            class="shopping-list__empty"
          >
            В этом промежутке блюд нет.
          </p>

          <div v-else-if="itemSections.length > 0" class="shopping-list__sections">
            <section
              v-for="section in itemSections"
              :key="section.category"
              class="shopping-list__section"
            >
              <h2 class="shopping-list__section-title">{{ section.category }}</h2>
              <ul class="shopping-list__items">
                <li v-for="item in section.items" :key="item.id">
                  <UiShoppingRow
                    :name="item.name"
                    :amount="item.amount"
                    :checked="item.checked"
                    :disabled="
                      shoppingListState.loading || shoppingListState.mutatingIds.has(item.id)
                    "
                    @toggle="onToggle(item.id, $event)"
                  />
                </li>
              </ul>
            </section>
          </div>
        </template>

        <template v-else>
          <div class="shopping-list__picker">
            <div class="shopping-list__picker-head">
              <UiTextButton @click="closePicker">‹ Покупки</UiTextButton>
              <h2 class="shopping-list__picker-title">{{ pickerTitle }}</h2>
            </div>
            <UiWeekNav
              :label="monthLabel"
              :prev-disabled="monthPrevDisabled"
              @prev="goPrevMonth"
              @next="goNextMonth"
            />
            <div class="shopping-list__weekdays">
              <span v-for="label in WEEKDAY_LABELS" :key="label" class="shopping-list__weekday">{{
                label
              }}</span>
            </div>
            <div class="shopping-list__month-grid">
              <button
                v-for="cell in monthCells"
                :key="cell.date"
                class="shopping-list__month-cell"
                :class="{
                  'shopping-list__month-cell--outside': !cell.inMonth,
                  'shopping-list__month-cell--today': cell.isToday,
                  'shopping-list__month-cell--selected': cellSelected(cell.date),
                  'shopping-list__month-cell--past':
                    cell.inMonth &&
                    (shoppingListState.view === 'pick-from'
                      ? isPastDate(cell.date)
                      : isEndDateDisabled(cell.date, shoppingListState.from)),
                }"
                type="button"
                :disabled="cellDisabled(cell.date, cell.inMonth)"
                @click="selectPickerDate(cell.date, cell.inMonth)"
              >
                <span>{{ cell.day }}</span>
              </button>
            </div>

            <div class="shopping-list__slots">
              <p class="shopping-list__slots-label">Слот</p>
              <div class="shopping-list__slot-chips">
                <UiSlotChip
                  v-for="slot in MEAL_SLOTS"
                  :key="slot"
                  :label="MEAL_SLOT_LABELS[slot]"
                  :selected="shoppingListState.pickerSlot === slot"
                  :disabled="slotChipDisabled(slot)"
                  @select="selectSlot(slot)"
                />
              </div>
            </div>

            <div class="shopping-list__picker-footer">
              <UiButton variant="Primary" @click="confirmPicker">Готово</UiButton>
            </div>
          </div>
        </template>
      </div>
    </template>
  </AppFrame>
</template>

<style scoped>
.shopping-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-16);
  min-height: 100%;
}

.shopping-list--tablet {
  width: 100%;
  max-width: 390px;
  margin-inline: auto;
}

.shopping-list__range {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
}

.shopping-list--tablet .shopping-list__range,
.shopping-list--desktop .shopping-list__range {
  flex-direction: row;
}

.shopping-list__hint {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.shopping-list__hint p {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
}

.shopping-list__status,
.shopping-list__error,
.shopping-list__empty,
.shopping-list__picker-title,
.shopping-list__slots-label {
  margin: 0;
}

.shopping-list__status {
  color: var(--editor-text-secondary);
}

.shopping-list__error {
  font-size: var(--text-meta-size);
  color: var(--editor-text-danger);
}

.shopping-list__empty {
  font-size: var(--text-body-size);
  line-height: var(--text-body-line);
  color: var(--editor-text-secondary);
}

.shopping-list__sections {
  display: flex;
  flex-direction: column;
  gap: var(--space-16);
}

.shopping-list__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
}

.shopping-list__section-title {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
}

.shopping-list__items {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  margin: 0;
  padding: 0;
  list-style: none;
}

.shopping-list__picker {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-16);
}

.shopping-list__picker-head {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-8);
}

.shopping-list__picker-title {
  font-size: var(--text-title-size);
  font-weight: var(--text-title-weight);
  color: var(--editor-text-primary);
}

.shopping-list__weekdays,
.shopping-list__month-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: var(--space-4);
}

.shopping-list__weekday {
  text-align: center;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  color: var(--editor-text-secondary);
}

.shopping-list__month-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 48px;
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-8);
  background: var(--editor-bg-surface);
  cursor: pointer;
  font-size: var(--text-body-size);
  font-weight: var(--text-title-weight);
  color: var(--editor-text-primary);
}

.shopping-list__month-cell--outside {
  opacity: 0.35;
  cursor: default;
}

.shopping-list__month-cell--past {
  opacity: 0.45;
}

.shopping-list__month-cell--today {
  border-color: var(--editor-border-strong);
}

.shopping-list__month-cell--selected {
  background: var(--editor-bg-accent-soft);
  color: var(--editor-text-accent);
}

.shopping-list__month-cell:disabled {
  cursor: default;
}

.shopping-list__slots {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
}

.shopping-list__slots-label {
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  color: var(--editor-text-secondary);
}

.shopping-list__slot-chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-8);
}

.shopping-list__picker-footer {
  margin-top: auto;
  display: flex;
  justify-content: stretch;
}

.shopping-list__picker-footer :deep(.ui-button) {
  width: 100%;
}
</style>
