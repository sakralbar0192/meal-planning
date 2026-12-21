<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppFrame from '../layout/AppFrame.vue'
import {
  isMealSlot,
  isProductUnit,
  PRODUCT_UNITS,
  type ProductUnit,
} from '../meal-plan/meal-plan.ts'
import { addProduct, saveProduct } from '../products/product-collection.ts'
import {
  productNameError,
  productUnitError,
  toProductDraft,
  toProductPatch,
  type Product,
} from '../products/product.ts'
import {
  badgeSource,
  emptyMacroInputs,
  MACRO_FIELDS,
  MACRO_INVALID_TEXT,
  macroInputsFromMacros,
  NUTRITION_HINTS,
  nutritionStatusLabel,
  nutritionView,
  parseMacroInputs,
} from '../products/product-nutrition.ts'
import { ProductsApiError } from '../products/products-api.ts'
import SourceBadge from './ui/SourceBadge.vue'
import UiButton from './ui/UiButton.vue'
import UiField from './ui/UiField.vue'

const SAVE_ERROR_TEXT = 'Не удалось сохранить. Попробуйте ещё раз.'

const route = useRoute()
const router = useRouter()

const name = ref('')
const defaultUnit = ref<ProductUnit>('г')
const macros = reactive(emptyMacroInputs())
const saved = ref<Product | null>(null)
const submitted = ref(false)
const saving = ref(false)
const saveError = ref('')

const nameErr = computed(() => (submitted.value ? productNameError(name.value) : ''))
const unitErr = computed(() => (submitted.value ? productUnitError(defaultUnit.value) : ''))

const view = computed(() =>
  nutritionView({
    inputs: macros,
    saved: saved.value,
    savedSource: saved.value?.nutritionSource ?? null,
  }),
)
const statusLabel = computed(() => nutritionStatusLabel(view.value))
const sourceBadge = computed(() => badgeSource(view.value))
const hint = computed(() => NUTRITION_HINTS[view.value])

const fromPlan = computed(() => route.query.from === 'plan')

const returnQuery = computed(() => {
  const date = typeof route.query.date === 'string' ? route.query.date : ''
  const slot = typeof route.query.slot === 'string' ? route.query.slot : ''
  const query: Record<string, string> = { kind: 'product' }
  if (date) query.date = date
  if (isMealSlot(slot)) query.slot = slot
  return query
})

function close() {
  void router.push({
    path: fromPlan.value ? '/plan' : '/plan/add',
    query: returnQuery.value,
  })
}

function applyProduct(product: Product) {
  saved.value = product
  name.value = product.name
  defaultUnit.value = product.defaultUnit
  Object.assign(macros, macroInputsFromMacros(product))
}

async function save() {
  if (saving.value) return
  submitted.value = true
  saveError.value = ''
  if (productNameError(name.value) || productUnitError(defaultUnit.value)) return
  const parsed = parseMacroInputs(macros)
  if (!parsed) {
    saveError.value = MACRO_INVALID_TEXT
    return
  }
  saving.value = true
  try {
    if (saved.value) {
      const patch = toProductPatch(saved.value, name.value, defaultUnit.value, parsed)
      if (patch) applyProduct(await saveProduct(saved.value.id, patch))
    } else {
      applyProduct(await addProduct(toProductDraft(name.value, defaultUnit.value, parsed)))
    }
  } catch (error) {
    saveError.value =
      error instanceof ProductsApiError && error.message.trim() !== ''
        ? error.message
        : SAVE_ERROR_TEXT
  } finally {
    saving.value = false
  }
}

function onUnitChange(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  if (isProductUnit(value)) defaultUnit.value = value
}
</script>

<template>
  <AppFrame title="Новый продукт" nav-active="plan" :show-tab-bar="false">
    <template #header="{ layout }">
      <div class="product-create__bar">
        <button
          class="product-create__link product-create__link--muted"
          type="button"
          @click="close"
        >
          Закрыть
        </button>
        <h1 class="product-create__title">Новый продукт</h1>
        <button class="product-create__link" type="button" :disabled="saving" @click="save">
          {{ layout === 'phone' ? 'Сохранить' : 'Готово' }}
        </button>
      </div>
    </template>
    <template #default>
      <form class="product-create" @submit.prevent="save">
        <UiField
          v-model="name"
          label="Название"
          tone="Display"
          :error="nameErr"
          :disabled="saving"
        />
        <div
          class="product-create__unit"
          :class="{ 'product-create__unit--error': unitErr !== '' }"
        >
          <label class="product-create__unit-card">
            <span class="product-create__unit-label">Единица</span>
            <select
              class="product-create__unit-select"
              :value="defaultUnit"
              :disabled="saving"
              @change="onUnitChange"
            >
              <option v-for="unit in PRODUCT_UNITS" :key="unit" :value="unit">{{ unit }}</option>
            </select>
          </label>
          <span v-if="unitErr" class="product-create__unit-error">{{ unitErr }}</span>
        </div>
        <section class="product-create__nutrition">
          <div class="product-create__nutrition-head">
            <span class="product-create__nutrition-title">КБЖУ на 100 г</span>
            <SourceBadge v-if="sourceBadge" :source="sourceBadge" />
            <span
              v-else-if="statusLabel"
              class="product-create__nutrition-status"
              :class="{ 'product-create__nutrition-status--failed': view === 'failed' }"
            >
              {{ statusLabel }}
            </span>
          </div>
          <div class="product-create__macros">
            <UiField
              v-for="field in MACRO_FIELDS"
              :key="field.key"
              v-model="macros[field.key]"
              :label="field.label"
              placeholder="—"
              inputmode="decimal"
              :disabled="saving"
            />
          </div>
          <p
            class="product-create__hint"
            :class="{
              'product-create__hint--secondary': view === 'ai',
              'product-create__hint--failed': view === 'failed',
            }"
          >
            {{ hint }}
          </p>
        </section>
        <p v-if="saveError" class="product-create__error">{{ saveError }}</p>
        <UiButton class="product-create__submit" type="submit" :disabled="saving">
          Создать продукт
        </UiButton>
      </form>
    </template>
  </AppFrame>
</template>

<style scoped>
.product-create__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-12);
  padding: var(--space-16) var(--space-20);
}

.product-create__title {
  margin: 0;
  font-size: var(--text-title-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-title-line);
  color: var(--editor-text-primary);
}

.product-create__link {
  border: none;
  background: transparent;
  padding: 0;
  font-size: var(--text-button-size);
  font-weight: var(--text-button-weight);
  color: var(--editor-text-accent);
  cursor: pointer;
}

.product-create__link--muted {
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  color: var(--editor-text-secondary);
}

.product-create__link:disabled {
  color: var(--editor-text-disabled);
  cursor: default;
}

.product-create {
  display: flex;
  flex-direction: column;
  gap: var(--space-16);
  padding-bottom: var(--space-24);
}

.product-create__unit {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.product-create__unit-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  padding: var(--space-16);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
  box-shadow: var(--shadow-lift);
}

.product-create__unit--error .product-create__unit-card {
  border-color: var(--editor-border-danger);
}

.product-create__unit-label {
  font-size: var(--text-meta-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
}

.product-create__unit-select {
  width: 100%;
  border: none;
  padding: 0;
  background: transparent;
  color: var(--editor-text-primary);
  font-size: var(--text-body-size);
  font-weight: var(--text-body-weight);
  line-height: var(--text-body-line);
}

.product-create__nutrition {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
}

.product-create__nutrition-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-12);
}

.product-create__nutrition-title {
  font-size: var(--text-label-size);
  font-weight: var(--text-label-weight);
  line-height: var(--text-label-line);
  letter-spacing: var(--text-label-tracking);
  text-transform: uppercase;
  color: var(--editor-text-secondary);
}

.product-create__nutrition-status {
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-placeholder);
}

.product-create__nutrition-status--failed {
  color: var(--editor-text-danger);
}

.product-create__macros {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-8);
}

.product-create__hint {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-placeholder);
}

.product-create__hint--secondary {
  color: var(--editor-text-secondary);
}

.product-create__hint--failed {
  color: var(--editor-text-danger);
}

.product-create__unit-error,
.product-create__error {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-danger);
}

.product-create__submit {
  width: 100%;
}
</style>
