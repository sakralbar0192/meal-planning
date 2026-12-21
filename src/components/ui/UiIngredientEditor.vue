<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, useId, watch } from 'vue'
import {
  badgeSource as productBadgeSource,
  emptyMacroInputs,
  MACRO_FIELDS,
  macroInputsFromMacros,
  macrosEqual,
  parseMacroInputs,
  type MacroInputs,
  type NutritionMacros,
  type NutritionSource,
} from '../../products/product-nutrition.ts'
import {
  BY_TASTE_AMOUNT,
  UNIT_CATALOG,
  buildIngredient,
  filterSuggestions,
  formatAmount,
  ingredientNameError,
  ingredientQtyError,
  ingredientUnitError,
  isByTasteAmount,
  parseAmount,
  qtySuggestions,
} from '../../recipes/recipe-form.ts'
import {
  formatAmountGrams,
  GRAMS_HINT_BODY,
  gramsHintTitle,
  ingredientBadgeSource,
  parseAmountGramsInput,
} from '../../recipes/recipe-nutrition.ts'
import { macrosFromIngredient, type Ingredient } from '../../recipes/recipe.ts'
import { suggestAmountGrams } from '../../recipes/recipes-api.ts'
import SourceBadge from './SourceBadge.vue'
import UiButton from './UiButton.vue'

const props = withDefaults(
  defineProps<{
    mode: 'add' | 'edit'
    ingredient?: Ingredient
    disabled?: boolean
    nameSuggestions?: readonly string[]
    unitSuggestions?: readonly string[]
  }>(),
  {
    ingredient: undefined,
    disabled: false,
    nameSuggestions: () => [],
    unitSuggestions: () => [...UNIT_CATALOG],
  },
)

const emit = defineEmits<{
  cancel: []
  save: [ingredient: Ingredient]
  remove: []
}>()

const name = ref('')
const qty = ref('')
const unit = ref('')
const byTaste = ref(false)
const grams = ref('')
const gramsManual = ref(false)
const macros = reactive<MacroInputs>(emptyMacroInputs())
const savedMacros = ref<NutritionMacros | null>(null)
const savedSource = ref<NutritionSource | null>(null)
const submitted = ref(false)
const nameOpen = ref(false)
const qtyOpen = ref(false)
const unitOpen = ref(false)
const hydrating = ref(false)

const nameId = useId()
const qtyId = useId()
const unitId = useId()
const gramsId = useId()

let suggestTimer: ReturnType<typeof setTimeout> | undefined
let suggestSequence = 0
let pendingSuggest: Promise<void> | null = null

watch(
  () => [props.mode, props.ingredient?.id] as const,
  () => {
    hydrating.value = true
    submitted.value = false
    nameOpen.value = false
    qtyOpen.value = false
    unitOpen.value = false
    gramsManual.value = false
    if (props.mode === 'edit' && props.ingredient) {
      name.value = props.ingredient.name
      byTaste.value = isByTasteAmount(props.ingredient.amount)
      savedMacros.value = macrosFromIngredient(props.ingredient)
      savedSource.value = props.ingredient.nutritionSource ?? null
      Object.assign(macros, macroInputsFromMacros(savedMacros.value))
      grams.value = formatAmountGrams(props.ingredient.amountGrams)
      gramsManual.value = props.ingredient.amountGrams != null
      if (byTaste.value) {
        qty.value = BY_TASTE_AMOUNT
        unit.value = ''
        hydrating.value = false
        return
      }
      const parts = parseAmount(props.ingredient.amount)
      qty.value = parts.qty
      unit.value = parts.unit
      hydrating.value = false
      return
    }
    name.value = ''
    qty.value = ''
    unit.value = ''
    byTaste.value = false
    grams.value = ''
    Object.assign(macros, emptyMacroInputs())
    savedMacros.value = null
    savedSource.value = null
    hydrating.value = false
  },
  { immediate: true },
)

const nameErr = computed(() => (submitted.value ? ingredientNameError(name.value) : undefined))
const qtyErr = computed(() =>
  submitted.value ? ingredientQtyError(qty.value, byTaste.value) : undefined,
)
const unitErr = computed(() =>
  submitted.value ? ingredientUnitError(unit.value, byTaste.value) : undefined,
)
const confirmLabel = computed(() => (props.mode === 'edit' ? 'Сохранить' : 'Добавить'))
const amountText = computed(() =>
  byTaste.value ? BY_TASTE_AMOUNT : formatAmount(qty.value, unit.value),
)
const showGrams = computed(
  () => !byTaste.value && name.value.trim() !== '' && amountText.value !== '',
)
const parsedGrams = computed(() => parseAmountGramsInput(grams.value))
const gramsErr = computed(() => submitted.value && parsedGrams.value === undefined)
const parsedMacros = computed(() => parseMacroInputs(macros))
const macrosErr = computed(() => submitted.value && parsedMacros.value === null)
const sourceBadge = computed(() => {
  const parsed = parsedMacros.value
  if (parsed === null) return productBadgeSource('manual')
  const dirty = savedMacros.value === null || !macrosEqual(parsed, savedMacros.value)
  return ingredientBadgeSource({
    dirty,
    macros: parsed,
    savedSource: savedSource.value,
  })
})
const hintTitle = computed(() => {
  if (!showGrams.value || parsedGrams.value === null || parsedGrams.value === undefined) return ''
  return gramsHintTitle(amountText.value, parsedGrams.value)
})

const nameMatches = computed(() =>
  nameOpen.value ? filterSuggestions(name.value, props.nameSuggestions) : [],
)
const qtyMatches = computed(() => (qtyOpen.value ? qtySuggestions(qty.value) : []))
const unitMatches = computed(() =>
  unitOpen.value && !byTaste.value ? filterSuggestions(unit.value, props.unitSuggestions) : [],
)

watch(
  () => [name.value, amountText.value, byTaste.value, showGrams.value] as const,
  () => {
    if (hydrating.value || props.disabled) return
    gramsManual.value = false
    scheduleSuggest()
  },
)

onMounted(() => {
  scheduleSuggest()
})

onUnmounted(() => {
  if (suggestTimer !== undefined) clearTimeout(suggestTimer)
})

function applyQty(value: string) {
  qty.value = value
  byTaste.value = isByTasteAmount(value)
  if (byTaste.value) {
    unit.value = ''
    unitOpen.value = false
    grams.value = ''
  }
}

function pickName(value: string) {
  name.value = value
  nameOpen.value = false
}

function pickQty(value: string) {
  applyQty(value)
  qtyOpen.value = false
}

function clearByTaste() {
  if (props.disabled) return
  applyQty('')
  qtyOpen.value = true
}

function pickUnit(value: string) {
  unit.value = value
  unitOpen.value = false
}

function onQtyInput() {
  qtyOpen.value = true
  applyQty(qty.value)
}

function onGramsInput() {
  gramsManual.value = true
}

function scheduleSuggest() {
  if (suggestTimer !== undefined) clearTimeout(suggestTimer)
  if (!showGrams.value) {
    grams.value = ''
    pendingSuggest = null
    return
  }
  if (gramsManual.value) return
  suggestTimer = setTimeout(() => {
    pendingSuggest = requestSuggest()
  }, 250)
}

async function requestSuggest() {
  if (!showGrams.value || gramsManual.value) return
  const sequence = ++suggestSequence
  const requestName = name.value.trim()
  const requestAmount = amountText.value
  try {
    const result = await suggestAmountGrams(requestName, requestAmount)
    if (sequence !== suggestSequence || gramsManual.value) return
    if (name.value.trim() !== requestName || amountText.value !== requestAmount) return
    grams.value = formatAmountGrams(result.amountGrams)
  } catch {
    if (sequence !== suggestSequence) return
  }
}

async function confirm(): Promise<boolean> {
  if (props.disabled) return false
  submitted.value = true
  nameOpen.value = false
  qtyOpen.value = false
  unitOpen.value = false
  if (
    ingredientNameError(name.value) ||
    ingredientQtyError(qty.value, byTaste.value) ||
    ingredientUnitError(unit.value, byTaste.value)
  ) {
    return false
  }
  if (!byTaste.value && !gramsManual.value && showGrams.value && grams.value.trim() === '') {
    if (suggestTimer !== undefined) {
      clearTimeout(suggestTimer)
      suggestTimer = undefined
    }
    pendingSuggest = requestSuggest()
    await pendingSuggest
  } else if (pendingSuggest) {
    await pendingSuggest
  }
  const nextGrams = byTaste.value ? null : parseAmountGramsInput(grams.value)
  const nextMacros = parseMacroInputs(macros)
  if (nextGrams === undefined || nextMacros === null) return false
  const dirty = savedMacros.value === null || !macrosEqual(nextMacros, savedMacros.value)
  const nutritionSource = dirty
    ? nextMacros.kcal !== null ||
      nextMacros.protein !== null ||
      nextMacros.fat !== null ||
      nextMacros.carbs !== null
      ? 'manual'
      : null
    : savedSource.value
  const id = props.mode === 'edit' && props.ingredient ? props.ingredient.id : crypto.randomUUID()
  emit(
    'save',
    buildIngredient(name.value, qty.value, unit.value, id, byTaste.value, {
      ...nextMacros,
      nutritionSource,
      amountGrams: nextGrams,
    }),
  )
  return true
}

async function flushForSubmit(): Promise<boolean> {
  if (props.disabled) return false
  if (
    props.mode === 'add' &&
    name.value.trim() === '' &&
    !byTaste.value &&
    qty.value.trim() === '' &&
    unit.value.trim() === ''
  ) {
    emit('cancel')
    return true
  }
  return confirm()
}

defineExpose({ flushForSubmit })
</script>

<template>
  <div class="ui-ingredient-editor">
    <div class="ui-ingredient-editor__field ui-ingredient-editor__field--suggest">
      <label class="ui-ingredient-editor__label" :for="nameId">Ингредиент</label>
      <div
        class="ui-ingredient-editor__control"
        :class="{ 'ui-ingredient-editor__control--error': nameErr !== undefined }"
      >
        <input
          :id="nameId"
          v-model="name"
          class="ui-ingredient-editor__input"
          type="text"
          placeholder="Например, помидоры"
          :disabled="disabled"
          :aria-invalid="nameErr !== undefined || undefined"
          :aria-describedby="nameErr !== undefined ? `${nameId}-error` : undefined"
          autocomplete="off"
          @focus="nameOpen = true"
          @input="nameOpen = true"
          @blur="nameOpen = false"
          @keydown.enter.prevent="confirm"
        />
      </div>
      <ul
        v-if="nameMatches.length > 0"
        class="ui-ingredient-editor__suggest"
        role="listbox"
        @mousedown.prevent
      >
        <li v-for="item in nameMatches" :key="item">
          <button
            class="ui-ingredient-editor__suggest-item"
            type="button"
            role="option"
            @mousedown.prevent="pickName(item)"
          >
            {{ item }}
          </button>
        </li>
      </ul>
      <p v-if="nameErr !== undefined" :id="`${nameId}-error`" class="ui-ingredient-editor__error">
        {{ nameErr }}
      </p>
    </div>
    <div class="ui-ingredient-editor__amount">
      <div class="ui-ingredient-editor__field ui-ingredient-editor__field--suggest">
        <label class="ui-ingredient-editor__label" :for="qtyId">Сколько</label>
        <div
          class="ui-ingredient-editor__control"
          :class="{ 'ui-ingredient-editor__control--error': qtyErr !== undefined }"
        >
          <input
            :id="qtyId"
            v-model="qty"
            class="ui-ingredient-editor__input"
            type="text"
            placeholder="4"
            :disabled="disabled"
            :aria-invalid="qtyErr !== undefined || undefined"
            :aria-describedby="qtyErr !== undefined ? `${qtyId}-error` : undefined"
            autocomplete="off"
            @focus="qtyOpen = true"
            @input="onQtyInput"
            @blur="qtyOpen = false"
            @keydown.enter.prevent="confirm"
          />
          <button
            v-if="byTaste"
            class="ui-ingredient-editor__clear"
            type="button"
            aria-label="Сбросить количество"
            :disabled="disabled"
            @mousedown.prevent="clearByTaste"
          >
            <svg
              class="ui-ingredient-editor__clear-icon"
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M4 4L12 12M12 4L4 12"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
              />
            </svg>
          </button>
        </div>
        <ul
          v-if="qtyMatches.length > 0"
          class="ui-ingredient-editor__suggest"
          role="listbox"
          @mousedown.prevent
        >
          <li v-for="item in qtyMatches" :key="item">
            <button
              class="ui-ingredient-editor__suggest-item"
              type="button"
              role="option"
              @mousedown.prevent="pickQty(item)"
            >
              {{ item }}
            </button>
          </li>
        </ul>
        <p v-if="qtyErr !== undefined" :id="`${qtyId}-error`" class="ui-ingredient-editor__error">
          {{ qtyErr }}
        </p>
      </div>
      <div v-if="!byTaste" class="ui-ingredient-editor__field ui-ingredient-editor__field--suggest">
        <label class="ui-ingredient-editor__label" :for="unitId">Единица</label>
        <div
          class="ui-ingredient-editor__control"
          :class="{ 'ui-ingredient-editor__control--error': unitErr !== undefined }"
        >
          <input
            :id="unitId"
            v-model="unit"
            class="ui-ingredient-editor__input"
            type="text"
            placeholder="шт"
            :disabled="disabled"
            :aria-invalid="unitErr !== undefined || undefined"
            :aria-describedby="unitErr !== undefined ? `${unitId}-error` : undefined"
            autocomplete="off"
            @focus="unitOpen = true"
            @input="unitOpen = true"
            @blur="unitOpen = false"
            @keydown.enter.prevent="confirm"
          />
        </div>
        <ul
          v-if="unitMatches.length > 0"
          class="ui-ingredient-editor__suggest"
          role="listbox"
          @mousedown.prevent
        >
          <li v-for="item in unitMatches" :key="item">
            <button
              class="ui-ingredient-editor__suggest-item"
              type="button"
              role="option"
              @mousedown.prevent="pickUnit(item)"
            >
              {{ item }}
            </button>
          </li>
        </ul>
        <p v-if="unitErr !== undefined" :id="`${unitId}-error`" class="ui-ingredient-editor__error">
          {{ unitErr }}
        </p>
      </div>
    </div>
    <div v-if="showGrams" class="ui-ingredient-editor__grams">
      <label class="ui-ingredient-editor__card" :for="gramsId">
        <span class="ui-ingredient-editor__label">В граммах (для расчёта)</span>
        <input
          :id="gramsId"
          v-model="grams"
          class="ui-ingredient-editor__card-input"
          type="text"
          inputmode="decimal"
          :disabled="disabled"
          :aria-invalid="gramsErr || undefined"
          @input="onGramsInput"
          @keydown.enter.prevent="confirm"
        />
      </label>
      <div v-if="hintTitle" class="ui-ingredient-editor__hint">
        <p class="ui-ingredient-editor__hint-title">{{ hintTitle }}</p>
        <p class="ui-ingredient-editor__hint-body">{{ GRAMS_HINT_BODY }}</p>
      </div>
    </div>
    <section class="ui-ingredient-editor__nutrition">
      <div class="ui-ingredient-editor__nutrition-head">
        <span class="ui-ingredient-editor__nutrition-title">КБЖУ на 100 г</span>
        <SourceBadge v-if="sourceBadge" :source="sourceBadge" />
      </div>
      <div class="ui-ingredient-editor__macros">
        <label
          v-for="field in MACRO_FIELDS"
          :key="field.key"
          class="ui-ingredient-editor__card"
          :class="{ 'ui-ingredient-editor__card--error': macrosErr }"
        >
          <span class="ui-ingredient-editor__label">{{ field.label }}</span>
          <input
            v-model="macros[field.key]"
            class="ui-ingredient-editor__card-input"
            type="text"
            inputmode="decimal"
            placeholder="—"
            :disabled="disabled"
            :aria-invalid="macrosErr || undefined"
            @keydown.enter.prevent="confirm"
          />
        </label>
      </div>
    </section>
    <div class="ui-ingredient-editor__actions">
      <button
        class="ui-ingredient-editor__cancel"
        type="button"
        :disabled="disabled"
        @click="emit('cancel')"
      >
        Отмена
      </button>
      <UiButton :disabled="disabled" @click="confirm">{{ confirmLabel }}</UiButton>
    </div>
    <button
      v-if="mode === 'edit'"
      class="ui-ingredient-editor__delete"
      type="button"
      :disabled="disabled"
      @click="emit('remove')"
    >
      Удалить
    </button>
  </div>
</template>

<style scoped>
.ui-ingredient-editor {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
  padding: var(--space-16);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
  overflow: visible;
}

.ui-ingredient-editor__field {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
}

.ui-ingredient-editor__field--suggest {
  position: relative;
  z-index: 1;
}

.ui-ingredient-editor__label {
  font-size: var(--text-label-size);
  font-weight: var(--text-label-weight);
  line-height: var(--text-label-line);
  letter-spacing: var(--text-label-tracking);
  text-transform: uppercase;
  color: var(--editor-text-secondary);
}

.ui-ingredient-editor__control {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  width: 100%;
  padding: var(--space-12);
  border: var(--stroke-1) solid transparent;
  border-radius: var(--radius-8);
  background: var(--editor-bg-field);
}

.ui-ingredient-editor__control:focus-within {
  border-color: var(--editor-border-strong);
}

.ui-ingredient-editor__control--error,
.ui-ingredient-editor__control--error:focus-within {
  border-color: var(--editor-border-danger);
}

.ui-ingredient-editor__input {
  width: 100%;
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
  font-size: var(--text-body-size);
  font-weight: var(--text-body-weight);
  line-height: var(--text-body-line);
  color: var(--editor-text-primary);
  outline: none;
}

.ui-ingredient-editor__input::placeholder {
  color: var(--editor-text-placeholder);
}

.ui-ingredient-editor__input:disabled {
  color: var(--editor-text-disabled);
  cursor: not-allowed;
}

.ui-ingredient-editor__input:disabled::placeholder {
  color: var(--editor-text-disabled);
}

.ui-ingredient-editor__clear {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.25rem;
  height: 1.25rem;
  padding: 0;
  border: 0;
  border-radius: var(--radius-4);
  background: transparent;
  color: var(--editor-text-secondary);
  cursor: pointer;
}

.ui-ingredient-editor__clear:hover:not(:disabled) {
  color: var(--editor-text-primary);
}

.ui-ingredient-editor__clear:focus-visible {
  outline: var(--stroke-2) solid var(--editor-border-strong);
  outline-offset: 1px;
}

.ui-ingredient-editor__clear:disabled {
  color: var(--editor-text-disabled);
  cursor: not-allowed;
}

.ui-ingredient-editor__clear-icon {
  display: block;
}

.ui-ingredient-editor__error {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-danger);
}

.ui-ingredient-editor__amount {
  display: flex;
  gap: var(--space-8);
  overflow: visible;
}

.ui-ingredient-editor__suggest {
  position: absolute;
  top: calc(100% - var(--space-4));
  left: 0;
  right: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  margin: 0;
  padding: var(--space-8);
  list-style: none;
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-8);
  background: var(--editor-bg-surface);
  box-shadow: var(--shadow-lift);
}

.ui-ingredient-editor__suggest-item {
  display: block;
  width: 100%;
  padding: var(--space-8) var(--space-12);
  border: 0;
  border-radius: var(--radius-4);
  background: transparent;
  font-size: var(--text-body-size);
  font-weight: var(--text-body-weight);
  line-height: var(--text-body-line);
  color: var(--editor-text-primary);
  text-align: left;
  cursor: pointer;
}

.ui-ingredient-editor__suggest-item:hover,
.ui-ingredient-editor__suggest-item:focus-visible {
  background: var(--editor-bg-field);
}

.ui-ingredient-editor__grams,
.ui-ingredient-editor__nutrition {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
}

.ui-ingredient-editor__nutrition {
  gap: var(--space-12);
}

.ui-ingredient-editor__card {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-8);
  min-width: 0;
  padding: var(--space-12);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-8);
  background: var(--editor-bg-surface);
}

.ui-ingredient-editor__card:focus-within {
  border-color: var(--editor-border-strong);
}

.ui-ingredient-editor__card--error,
.ui-ingredient-editor__card--error:focus-within {
  border-color: var(--editor-border-danger);
}

.ui-ingredient-editor__card-input {
  width: 100%;
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
  font-size: var(--text-body-size);
  font-weight: var(--text-body-weight);
  line-height: var(--text-body-line);
  color: var(--editor-text-primary);
  outline: none;
}

.ui-ingredient-editor__card-input::placeholder {
  color: var(--editor-text-placeholder);
}

.ui-ingredient-editor__card-input:disabled {
  color: var(--editor-text-disabled);
  cursor: not-allowed;
}

.ui-ingredient-editor__hint {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-12);
  border-radius: var(--radius-8);
  background: var(--editor-bg-field);
}

.ui-ingredient-editor__hint-title,
.ui-ingredient-editor__hint-body {
  margin: 0;
}

.ui-ingredient-editor__hint-title {
  font-size: var(--text-body-size);
  font-weight: var(--text-body-weight);
  line-height: var(--text-body-line);
  color: var(--editor-text-primary);
}

.ui-ingredient-editor__hint-body {
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
}

.ui-ingredient-editor__nutrition-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-12);
}

.ui-ingredient-editor__nutrition-title {
  font-size: var(--text-label-size);
  font-weight: var(--text-label-weight);
  line-height: var(--text-label-line);
  letter-spacing: var(--text-label-tracking);
  text-transform: uppercase;
  color: var(--editor-text-secondary);
}

.ui-ingredient-editor__macros {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-8);
}

.ui-ingredient-editor__actions {
  display: flex;
  gap: var(--space-8);
}

.ui-ingredient-editor__actions > * {
  flex: 1;
  min-width: 0;
}

.ui-ingredient-editor__actions :deep(.ui-button) {
  width: 100%;
  padding-block: var(--space-12);
}

.ui-ingredient-editor__cancel {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-12);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
  font-size: var(--text-title-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-title-line);
  color: var(--editor-text-secondary);
}

.ui-ingredient-editor__cancel:hover:not(:disabled) {
  background: var(--editor-bg-field-hover);
}

.ui-ingredient-editor__cancel:focus-visible,
.ui-ingredient-editor__delete:focus-visible {
  border-color: var(--editor-border-strong);
}

.ui-ingredient-editor__cancel:disabled,
.ui-ingredient-editor__delete:disabled {
  color: var(--editor-text-disabled);
  cursor: not-allowed;
}

.ui-ingredient-editor__delete {
  padding: var(--space-4);
  border: var(--stroke-2) solid transparent;
  border-radius: var(--radius-4);
  font-size: var(--text-title-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-title-line);
  color: var(--editor-text-danger);
  text-align: center;
}

.ui-ingredient-editor__delete:hover:not(:disabled) {
  color: var(--editor-bg-danger-active);
}
</style>
