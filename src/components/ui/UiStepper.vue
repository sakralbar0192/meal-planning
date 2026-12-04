<script setup lang="ts">
withDefaults(
  defineProps<{
    value: number
    minusDisabled?: boolean
    disabled?: boolean
  }>(),
  {
    minusDisabled: false,
    disabled: false,
  },
)

defineEmits<{
  minus: []
  plus: []
}>()
</script>

<template>
  <div class="ui-stepper" :class="{ 'ui-stepper--disabled': disabled }">
    <button
      class="ui-stepper__button ui-stepper__button--minus"
      type="button"
      aria-label="Меньше"
      :disabled="disabled || minusDisabled"
      @click="$emit('minus')"
    >
      −
    </button>
    <span class="ui-stepper__value">{{ value }}</span>
    <button
      class="ui-stepper__button ui-stepper__button--plus"
      type="button"
      aria-label="Больше"
      :disabled="disabled"
      @click="$emit('plus')"
    >
      +
    </button>
  </div>
</template>

<style scoped>
.ui-stepper {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  width: 135px;
}

.ui-stepper__button {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--radius-8);
  font-size: var(--text-title-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-title-line);
}

.ui-stepper__button:focus-visible {
  box-shadow: inset 0 0 0 var(--stroke-2) var(--editor-border-strong);
}

.ui-stepper__button:disabled {
  background: var(--editor-bg-disabled);
  color: var(--editor-text-disabled);
  cursor: not-allowed;
}

.ui-stepper__button--minus {
  background: var(--editor-bg-muted);
  color: var(--editor-text-primary);
}

.ui-stepper__button--minus:hover:not(:disabled) {
  background: var(--editor-bg-muted-hover);
}

.ui-stepper__button--minus:active:not(:disabled) {
  background: var(--editor-bg-muted-active);
}

.ui-stepper__button--plus {
  background: var(--editor-bg-accent-soft);
  color: var(--editor-text-accent);
}

.ui-stepper__button--plus:hover:not(:disabled) {
  background: var(--editor-bg-accent-soft-hover);
}

.ui-stepper__button--plus:active:not(:disabled) {
  background: var(--editor-bg-accent-soft-active);
}

.ui-stepper__value {
  font-size: var(--text-title-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-title-line);
  color: var(--editor-text-primary);
}

.ui-stepper--disabled .ui-stepper__value {
  color: var(--editor-text-disabled);
}
</style>
