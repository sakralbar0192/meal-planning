<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppFrame from '../layout/AppFrame.vue'
import {
  formatIsoDate,
  isPastDate,
  monthGrid,
  monthTitle,
  parseIsoDate,
  shiftMonth,
  WEEKDAY_LABELS,
} from '../meal-plan/meal-plan.ts'
import {
  formatEndpointLabel,
  formatPeriodLabel,
  isEmptyShoppingList,
  isEndDateDisabled,
  isStartDateDisabled,
} from '../shopping-list/shopping-list.ts'
import {
  applyPeriodFromQuery,
  loadShoppingList,
  setPickerAnchor,
  setShoppingPeriod,
  setShoppingView,
  shoppingListState,
  todayIso,
  toggleShoppingItem,
} from '../shopping-list/shopping-list-collection.ts'
import UiButton from './ui/UiButton.vue'
import UiRangeEndpoint from './ui/UiRangeEndpoint.vue'
import UiShoppingRow from './ui/UiShoppingRow.vue'
import UiTextButton from './ui/UiTextButton.vue'
import UiWeekNav from './ui/UiWeekNav.vue'

const route = useRoute()
const router = useRouter()

const periodLabel = computed(() => formatPeriodLabel(shoppingListState.from, shoppingListState.to))
const pickerAnchor = computed(() => parseIsoDate(shoppingListState.pickerAnchor) ?? new Date())
const monthCells = computed(() => monthGrid(pickerAnchor.value))
const monthLabel = computed(() => monthTitle(pickerAnchor.value))
const listEmpty = computed(() => isEmptyShoppingList(shoppingListState.items))
const today = computed(() => todayIso())
const pickerTitle = computed(() =>
  shoppingListState.view === 'pick-from' ? 'Начало периода' : 'Конец периода',
)

const monthPrevDisabled = computed(() => {
  const anchor = pickerAnchor.value
  const prevMonthEnd = new Date(anchor.getFullYear(), anchor.getMonth(), 0)
  if (shoppingListState.view === 'pick-from') {
    return formatIsoDate(prevMonthEnd) < today.value
  }
  return formatIsoDate(prevMonthEnd) < shoppingListState.from
})

onMounted(() => {
  syncFromRoute()
  void reloadAndSyncQuery()
})

watch(
  () => `${String(route.query.from ?? '')}:${String(route.query.to ?? '')}`,
  (key, previous) => {
    if (key === previous) return
    const from = typeof route.query.from === 'string' ? route.query.from : ''
    const to = typeof route.query.to === 'string' ? route.query.to : ''
    if (from === shoppingListState.from && to === shoppingListState.to) return
    syncFromRoute()
    void loadShoppingList().catch(() => undefined)
  },
)

async function reloadAndSyncQuery() {
  await loadShoppingList().catch(() => undefined)
  if (route.query.from === shoppingListState.from && route.query.to === shoppingListState.to) {
    return
  }
  await router.replace({
    path: '/shopping',
    query: { from: shoppingListState.from, to: shoppingListState.to },
  })
}

function syncFromRoute() {
  const from = typeof route.query.from === 'string' ? route.query.from : null
  const to = typeof route.query.to === 'string' ? route.query.to : null
  applyPeriodFromQuery(from, to)
}

function openFromPicker() {
  setShoppingView('pick-from')
}

function openToPicker() {
  setShoppingView('pick-to')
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
  if (shoppingListState.view === 'pick-from') return isoDate === shoppingListState.from
  return isoDate === shoppingListState.to
}

function selectPickerDate(isoDate: string, inMonth: boolean) {
  if (cellDisabled(isoDate, inMonth)) return
  if (shoppingListState.view === 'pick-from') {
    setShoppingPeriod(isoDate, shoppingListState.to)
  } else if (shoppingListState.view === 'pick-to') {
    setShoppingPeriod(shoppingListState.from, isoDate)
  }
  setShoppingView('list')
  void reloadAndSyncQuery()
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
  <AppFrame title="Список" nav-active="shopping">
    <template #action>
      <span class="shopping-list__period-chip">{{ periodLabel }}</span>
    </template>
    <template #default="{ layout }">
      <div class="shopping-list" :class="`shopping-list--${layout}`">
        <template v-if="shoppingListState.view === 'list'">
          <div class="shopping-list__range">
            <UiRangeEndpoint
              label="С"
              :date-label="formatEndpointLabel(shoppingListState.from)"
              :disabled="shoppingListState.loading"
              @click="openFromPicker"
            />
            <UiRangeEndpoint
              label="До"
              :date-label="formatEndpointLabel(shoppingListState.to)"
              :disabled="shoppingListState.loading"
              @click="openToPicker"
            />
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

          <div
            v-if="listEmpty && !shoppingListState.loading && !shoppingListState.error"
            class="shopping-list__empty"
          >
            <p class="shopping-list__empty-title">Пока нечего покупать</p>
            <p class="shopping-list__empty-body">
              В выбранном периоде нет блюд в плане. Добавьте рецепты в план или измените даты.
            </p>
            <UiButton variant="Primary" @click="router.push('/plan')">К плану</UiButton>
          </div>

          <ul v-else-if="shoppingListState.items.length > 0" class="shopping-list__items">
            <li v-for="item in shoppingListState.items" :key="item.id">
              <UiShoppingRow
                :name="item.name"
                :amount="item.amount"
                :checked="item.checked"
                :disabled="shoppingListState.loading || shoppingListState.mutating"
                @toggle="onToggle(item.id, $event)"
              />
            </li>
          </ul>
        </template>

        <template v-else>
          <div class="shopping-list__picker">
            <div class="shopping-list__picker-head">
              <UiTextButton @click="closePicker">Назад</UiTextButton>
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

.shopping-list__period-chip {
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
  text-transform: capitalize;
}

.shopping-list__range {
  display: flex;
  gap: var(--space-8);
}

.shopping-list__status,
.shopping-list__error,
.shopping-list__empty-title,
.shopping-list__empty-body,
.shopping-list__picker-title {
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
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
  padding: var(--space-24);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-16);
  background: var(--editor-bg-surface);
}

.shopping-list__empty-title {
  font-size: var(--text-title-size);
  font-weight: var(--text-title-weight);
  color: var(--editor-text-primary);
}

.shopping-list__empty-body {
  font-size: var(--text-body-size);
  line-height: var(--text-body-line);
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
  flex-direction: column;
  gap: var(--space-16);
}

.shopping-list__picker-head {
  display: flex;
  align-items: center;
  gap: var(--space-12);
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
</style>
