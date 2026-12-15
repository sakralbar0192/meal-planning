<script setup lang="ts">
withDefaults(
  defineProps<{
    name: string
    amount?: string
    checked?: boolean
    disabled?: boolean
  }>(),
  {
    amount: '',
    checked: false,
    disabled: false,
  },
)

const emit = defineEmits<{
  toggle: [checked: boolean]
}>()
</script>

<template>
  <div class="ui-shopping-row" :class="{ 'ui-shopping-row--checked': checked }">
    <label class="ui-shopping-row__check">
      <input
        class="ui-shopping-row__input"
        type="checkbox"
        :checked="checked"
        :disabled="disabled"
        @change="emit('toggle', ($event.target as HTMLInputElement).checked)"
      />
      <span class="ui-shopping-row__box" aria-hidden="true" />
      <span class="ui-shopping-row__text">
        <span class="ui-shopping-row__name">{{ name }}</span>
        <span v-if="amount" class="ui-shopping-row__amount">{{ amount }}</span>
      </span>
    </label>
  </div>
</template>

<style scoped>
.ui-shopping-row {
  display: flex;
  align-items: center;
  gap: var(--space-8);
  padding: var(--space-12) var(--space-16);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
}

.ui-shopping-row__check {
  display: flex;
  flex: 1;
  align-items: flex-start;
  gap: var(--space-12);
  min-width: 0;
  cursor: pointer;
}

.ui-shopping-row__input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.ui-shopping-row__box {
  flex: 0 0 auto;
  width: 20px;
  height: 20px;
  margin-top: 2px;
  border: var(--stroke-2) solid var(--editor-border-strong);
  border-radius: var(--radius-4);
  background: var(--editor-bg-canvas);
}

.ui-shopping-row__input:checked + .ui-shopping-row__box {
  border-color: var(--editor-text-accent);
  background: var(--editor-bg-accent);
}

.ui-shopping-row__input:checked + .ui-shopping-row__box::after {
  content: '';
  display: block;
  width: 10px;
  height: 6px;
  margin: 4px auto 0;
  border-left: var(--stroke-2) solid var(--editor-text-on-accent, #fff);
  border-bottom: var(--stroke-2) solid var(--editor-text-on-accent, #fff);
  transform: rotate(-45deg);
}

.ui-shopping-row__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
}

.ui-shopping-row__name,
.ui-shopping-row__amount {
  margin: 0;
}

.ui-shopping-row__name {
  font-size: var(--text-body-size);
  font-weight: var(--text-body-weight);
  line-height: var(--text-body-line);
  color: var(--editor-text-primary);
}

.ui-shopping-row__amount {
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
}

.ui-shopping-row--checked .ui-shopping-row__name,
.ui-shopping-row--checked .ui-shopping-row__amount {
  color: var(--editor-text-secondary);
}

.ui-shopping-row__check:has(.ui-shopping-row__input:disabled) {
  cursor: default;
  opacity: 0.6;
}
</style>
