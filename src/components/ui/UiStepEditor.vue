<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { buildStep, stepTextError } from '../../recipes/recipe-form.ts'
import type { Step } from '../../recipes/recipe.ts'
import UiButton from './UiButton.vue'

const props = withDefaults(
  defineProps<{
    mode: 'add' | 'edit'
    step?: Step
    disabled?: boolean
  }>(),
  {
    step: undefined,
    disabled: false,
  },
)

const emit = defineEmits<{
  cancel: []
  save: [step: Step]
  remove: []
}>()

const text = ref('')
const submitted = ref(false)
const textId = useId()

watch(
  () => [props.mode, props.step?.id] as const,
  () => {
    submitted.value = false
    if (props.mode === 'edit' && props.step) {
      text.value = props.step.text
      return
    }
    text.value = ''
  },
  { immediate: true },
)

const textErr = computed(() => (submitted.value ? stepTextError(text.value) : undefined))
const confirmLabel = computed(() => (props.mode === 'edit' ? 'Сохранить' : 'Добавить'))

function confirm(): boolean {
  if (props.disabled) return false
  submitted.value = true
  if (stepTextError(text.value)) return false
  const id = props.mode === 'edit' && props.step ? props.step.id : crypto.randomUUID()
  emit('save', buildStep(text.value, id))
  return true
}

function flushForSubmit(): boolean {
  if (props.disabled) return false
  if (props.mode === 'add' && text.value.trim() === '') {
    emit('cancel')
    return true
  }
  return confirm()
}

defineExpose({ flushForSubmit })
</script>

<template>
  <div class="ui-step-editor">
    <div class="ui-step-editor__field">
      <label class="ui-step-editor__label" :for="textId">Шаг</label>
      <textarea
        :id="textId"
        v-model="text"
        class="ui-step-editor__input"
        :class="{ 'ui-step-editor__input--error': textErr !== undefined }"
        rows="3"
        :disabled="disabled"
        :aria-invalid="textErr !== undefined || undefined"
        :aria-describedby="textErr !== undefined ? `${textId}-error` : undefined"
      />
      <p v-if="textErr !== undefined" :id="`${textId}-error`" class="ui-step-editor__error">
        {{ textErr }}
      </p>
    </div>
    <div class="ui-step-editor__actions">
      <button
        class="ui-step-editor__cancel"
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
      class="ui-step-editor__delete"
      type="button"
      :disabled="disabled"
      @click="emit('remove')"
    >
      Удалить
    </button>
  </div>
</template>

<style scoped>
.ui-step-editor {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
  padding: var(--space-16);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
}

.ui-step-editor__field {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
}

.ui-step-editor__label {
  font-size: var(--text-label-size);
  font-weight: var(--text-label-weight);
  line-height: var(--text-label-line);
  letter-spacing: var(--text-label-tracking);
  text-transform: uppercase;
  color: var(--editor-text-secondary);
}

.ui-step-editor__input {
  width: 100%;
  padding: var(--space-12);
  border: var(--stroke-1) solid transparent;
  border-radius: var(--radius-8);
  background: var(--editor-bg-field);
  font-size: var(--text-body-size);
  font-weight: var(--text-body-weight);
  line-height: var(--text-body-line);
  color: var(--editor-text-primary);
  resize: vertical;
  outline: none;
}

.ui-step-editor__input:focus-visible {
  border-color: var(--editor-border-strong);
}

.ui-step-editor__input--error,
.ui-step-editor__input--error:focus-visible {
  border-color: var(--editor-border-danger);
}

.ui-step-editor__input:disabled {
  color: var(--editor-text-disabled);
  cursor: not-allowed;
}

.ui-step-editor__error {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-danger);
}

.ui-step-editor__actions {
  display: flex;
  gap: var(--space-8);
}

.ui-step-editor__actions > * {
  flex: 1;
  min-width: 0;
}

.ui-step-editor__actions :deep(.ui-button) {
  width: 100%;
  padding-block: var(--space-12);
}

.ui-step-editor__cancel {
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

.ui-step-editor__cancel:hover:not(:disabled) {
  background: var(--editor-bg-field-hover);
}

.ui-step-editor__cancel:focus-visible,
.ui-step-editor__delete:focus-visible {
  border-color: var(--editor-border-strong);
}

.ui-step-editor__cancel:disabled,
.ui-step-editor__delete:disabled {
  color: var(--editor-text-disabled);
  cursor: not-allowed;
}

.ui-step-editor__delete {
  padding: var(--space-4);
  border: var(--stroke-2) solid transparent;
  border-radius: var(--radius-4);
  font-size: var(--text-title-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-title-line);
  color: var(--editor-text-danger);
  text-align: center;
}

.ui-step-editor__delete:hover:not(:disabled) {
  color: var(--editor-bg-danger-active);
}
</style>
