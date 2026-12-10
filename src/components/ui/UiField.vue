<script setup lang="ts">
import { nextTick, onMounted, ref, useId, watch } from 'vue'
import { sanitizeMinutes } from '../../recipes/recipe-form.ts'

const props = withDefaults(
  defineProps<{
    label: string
    placeholder?: string
    tone?: 'Display' | 'Body'
    error?: string
    muted?: boolean
    disabled?: boolean
    grow?: boolean
    digits?: boolean
    inputmode?: 'text' | 'numeric' | 'decimal' | 'tel' | 'email' | 'url' | 'search' | 'none'
  }>(),
  {
    placeholder: '',
    tone: 'Body',
    error: '',
    muted: false,
    disabled: false,
    grow: false,
    digits: false,
    inputmode: undefined,
  },
)

const model = defineModel<string>({ default: '' })

const inputId = useId()
const growEl = ref<HTMLTextAreaElement | null>(null)

function syncGrowHeight() {
  const el = growEl.value
  if (!el || !props.grow) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}

function onPlainInput(event: Event) {
  const el = event.target as HTMLInputElement
  if (!props.digits) {
    model.value = el.value
    return
  }
  const next = sanitizeMinutes(el.value)
  if (el.value !== next) el.value = next
  model.value = next
}

watch(model, () => {
  void nextTick(syncGrowHeight)
})

onMounted(() => {
  syncGrowHeight()
})
</script>

<template>
  <div
    class="ui-field"
    :class="[
      `ui-field--${tone}`,
      {
        'ui-field--error': error !== '',
        'ui-field--muted': muted,
        'ui-field--disabled': disabled,
        'ui-field--grow': grow,
      },
    ]"
  >
    <label class="ui-field__card" :for="inputId">
      <span class="ui-field__label">{{ label }}</span>
      <textarea
        v-if="grow"
        :id="inputId"
        ref="growEl"
        v-model="model"
        class="ui-field__input ui-field__input--grow"
        rows="1"
        :placeholder="placeholder"
        :disabled="disabled"
        :aria-invalid="error !== '' || undefined"
        :aria-describedby="error !== '' ? `${inputId}-error` : undefined"
        @input="syncGrowHeight"
      />
      <input
        v-else
        :id="inputId"
        class="ui-field__input"
        type="text"
        :value="model"
        :inputmode="inputmode ?? (digits ? 'numeric' : undefined)"
        :placeholder="placeholder"
        :disabled="disabled"
        :aria-invalid="error !== '' || undefined"
        :aria-describedby="error !== '' ? `${inputId}-error` : undefined"
        @input="onPlainInput"
      />
    </label>
    <p v-if="error !== ''" :id="`${inputId}-error`" class="ui-field__error">{{ error }}</p>
  </div>
</template>

<style scoped>
.ui-field {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
}

.ui-field__card {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-8);
  padding: var(--space-16);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
  box-shadow: var(--shadow-lift);
}

.ui-field:not(.ui-field--disabled) .ui-field__card:hover {
  background: var(--editor-bg-field-hover);
}

.ui-field:not(.ui-field--disabled) .ui-field__card:active {
  background: var(--editor-bg-field-active);
}

.ui-field:not(.ui-field--disabled):focus-within .ui-field__card {
  border-width: var(--stroke-2);
  border-color: var(--editor-border-strong);
  background: var(--editor-bg-surface);
  padding: calc(var(--space-16) - 1px);
}

.ui-field--error .ui-field__card,
.ui-field--error:focus-within .ui-field__card {
  border-color: var(--editor-border-danger);
}

.ui-field--disabled .ui-field__card {
  border-color: var(--editor-border-disabled);
  background: var(--editor-bg-disabled);
  box-shadow: none;
  cursor: not-allowed;
}

.ui-field__label {
  font-size: var(--text-label-size);
  font-weight: var(--text-label-weight);
  line-height: var(--text-label-line);
  letter-spacing: var(--text-label-tracking);
  text-transform: uppercase;
  color: var(--editor-text-secondary);
}

.ui-field--disabled .ui-field__label {
  color: var(--editor-text-disabled);
}

.ui-field__input {
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  font-size: var(--text-body-size);
  font-weight: var(--text-body-weight);
  line-height: var(--text-body-line);
  color: var(--editor-text-primary);
  outline: none;
}

.ui-field__input--grow {
  display: block;
  overflow: hidden;
  resize: none;
  field-sizing: content;
}

.ui-field--Display .ui-field__input {
  font-size: var(--text-display-size);
  font-weight: var(--text-display-weight);
  line-height: var(--text-display-line);
}

.ui-field__input::placeholder {
  color: var(--editor-text-placeholder);
}

.ui-field--muted .ui-field__input::placeholder {
  color: var(--editor-text-secondary);
}

.ui-field__input:disabled {
  color: var(--editor-text-disabled);
  cursor: not-allowed;
}

.ui-field__input:disabled::placeholder {
  color: var(--editor-text-disabled);
}

.ui-field__error {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-danger);
}
</style>
