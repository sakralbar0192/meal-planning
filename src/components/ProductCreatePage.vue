<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppFrame from '../layout/AppFrame.vue'
import {
  isMealSlot,
  isProductUnit,
  PRODUCT_UNITS,
  type ProductUnit,
} from '../meal-plan/meal-plan.ts'
import { addProduct } from '../products/product-collection.ts'
import { productNameError, productUnitError, toProductDraft } from '../products/product.ts'
import { ProductsApiError } from '../products/products-api.ts'
import UiButton from './ui/UiButton.vue'
import UiField from './ui/UiField.vue'

const SAVE_ERROR_TEXT = 'Не удалось сохранить. Попробуйте ещё раз.'

const route = useRoute()
const router = useRouter()

const name = ref('')
const defaultUnit = ref<ProductUnit>('г')
const submitted = ref(false)
const saving = ref(false)
const saveError = ref('')

const nameErr = computed(() => (submitted.value ? productNameError(name.value) : ''))
const unitErr = computed(() => (submitted.value ? productUnitError(defaultUnit.value) : ''))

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

async function save() {
  if (saving.value) return
  submitted.value = true
  saveError.value = ''
  if (productNameError(name.value) || productUnitError(defaultUnit.value)) return
  saving.value = true
  try {
    await addProduct(toProductDraft(name.value, defaultUnit.value))
    close()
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
