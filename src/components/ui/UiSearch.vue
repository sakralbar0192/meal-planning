<script setup lang="ts">
defineOptions({ inheritAttrs: false })

withDefaults(
  defineProps<{
    placeholder?: string
    label?: string
    disabled?: boolean
  }>(),
  {
    placeholder: 'Поиск рецептов…',
    label: 'Поиск',
    disabled: false,
  },
)

const model = defineModel<string>({ default: '' })
</script>

<template>
  <label class="ui-search" :class="{ 'ui-search--disabled': disabled }">
    <span class="ui-search__label">{{ label }}</span>
    <input
      v-model="model"
      v-bind="$attrs"
      class="ui-search__input"
      type="search"
      :placeholder="placeholder"
      :disabled="disabled"
    />
  </label>
</template>

<style scoped>
.ui-search {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  padding: var(--space-12);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-field);
}

.ui-search:hover:not(.ui-search--disabled) {
  background: var(--editor-bg-field-hover);
}

.ui-search:active:not(.ui-search--disabled) {
  background: var(--editor-bg-field-active);
}

.ui-search:focus-within:not(.ui-search--disabled) {
  border-width: var(--stroke-2);
  border-color: var(--editor-border-strong);
  background: var(--editor-bg-field);
  padding: calc(var(--space-12) - 1px);
}

.ui-search--disabled {
  border-color: var(--editor-border-disabled);
  background: var(--editor-bg-disabled);
  cursor: not-allowed;
}

.ui-search__label {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.ui-search__input {
  width: 100%;
  font-size: var(--text-body-size);
  font-weight: var(--text-body-weight);
  line-height: var(--text-body-line);
  color: var(--editor-text-primary);
  outline: none;
}

.ui-search__input:disabled {
  color: var(--editor-text-disabled);
  cursor: not-allowed;
}

.ui-search__input:disabled::placeholder {
  color: var(--editor-text-disabled);
}

.ui-search__input::-webkit-search-cancel-button {
  appearance: none;
}
</style>
