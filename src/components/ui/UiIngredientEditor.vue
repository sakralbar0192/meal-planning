<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import {
  buildIngredient,
  ingredientNameError,
  parseAmount,
} from '../../recipes/recipe-form.ts'
import type { Ingredient } from '../../recipes/recipe.ts'
import UiButton from './UiButton.vue'

const props = withDefaults(
  defineProps<{
    mode: 'add' | 'edit'
    ingredient?: Ingredient
    disabled?: boolean
  }>(),
  {
    ingredient: undefined,
    disabled: false,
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
const submitted = ref(false)

const nameId = useId()
const qtyId = useId()
const unitId = useId()

watch(
  () => [props.mode, props.ingredient?.id] as const,
  () => {
    submitted.value = false
    if (props.mode === 'edit' && props.ingredient) {
      name.value = props.ingredient.name
      const parts = parseAmount(props.ingredient.amount)
      qty.value = parts.qty
      unit.value = parts.unit
      return
    }
    name.value = ''
    qty.value = ''
    unit.value = ''
  },
  { immediate: true },
)

const nameErr = computed(() => (submitted.value ? ingredientNameError(name.value) : undefined))
const confirmLabel = computed(() => (props.mode === 'edit' ? 'Сохранить' : 'Добавить'))

function confirm(): boolean {
  if (props.disabled) return false
  submitted.value = true
  if (ingredientNameError(name.value)) return false
  const id = props.mode === 'edit' && props.ingredient ? props.ingredient.id : crypto.randomUUID()
  emit('save', buildIngredient(name.value, qty.value, unit.value, id))
  return true
}

function flushForSubmit(): boolean {
  if (props.disabled) return false
  if (props.mode === 'add' && name.value.trim() === '') {
    emit('cancel')
    return true
  }
  return confirm()
}

defineExpose({ flushForSubmit })
</script>

<template>
  <div class="ui-ingredient-editor">
    <div class="ui-ingredient-editor__field">
      <label class="ui-ingredient-editor__label" :for="nameId">Ингредиент</label>
      <input
        :id="nameId"
        v-model="name"
        class="ui-ingredient-editor__input"
        type="text"
        :disabled="disabled"
        :aria-invalid="nameErr !== undefined || undefined"
        :aria-describedby="nameErr !== undefined ? `${nameId}-error` : undefined"
        @keydown.enter.prevent="confirm"
      />
      <p v-if="nameErr !== undefined" :id="`${nameId}-error`" class="ui-ingredient-editor__error">
        {{ nameErr }}
      </p>
    </div>
    <div class="ui-ingredient-editor__amount">
      <div class="ui-ingredient-editor__field">
        <label class="ui-ingredient-editor__label" :for="qtyId">Сколько</label>
        <input
          :id="qtyId"
          v-model="qty"
          class="ui-ingredient-editor__input"
          type="text"
          :disabled="disabled"
          @keydown.enter.prevent="confirm"
        />
      </div>
      <div class="ui-ingredient-editor__field">
        <label class="ui-ingredient-editor__label" :for="unitId">Единица</label>
        <input
          :id="unitId"
          v-model="unit"
          class="ui-ingredient-editor__input"
          type="text"
          :disabled="disabled"
          @keydown.enter.prevent="confirm"
        />
      </div>
    </div>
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
}

.ui-ingredient-editor__field {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
}

.ui-ingredient-editor__label {
  font-size: var(--text-label-size);
  font-weight: var(--text-label-weight);
  line-height: var(--text-label-line);
  letter-spacing: var(--text-label-tracking);
  text-transform: uppercase;
  color: var(--editor-text-secondary);
}

.ui-ingredient-editor__input {
  width: 100%;
  padding: var(--space-12);
  border: var(--stroke-1) solid transparent;
  border-radius: var(--radius-8);
  background: var(--editor-bg-field);
  font-size: var(--text-body-size);
  font-weight: var(--text-body-weight);
  line-height: var(--text-body-line);
  color: var(--editor-text-primary);
  outline: none;
}

.ui-ingredient-editor__input:focus-visible {
  border-color: var(--editor-border-strong);
}

.ui-ingredient-editor__input:disabled {
  color: var(--editor-text-disabled);
  cursor: not-allowed;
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
