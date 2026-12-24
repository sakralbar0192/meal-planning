<script setup lang="ts">
export type KindTab = 'recipe' | 'product'

const props = withDefaults(
  defineProps<{
    modelValue: KindTab
    disabled?: boolean
  }>(),
  {
    disabled: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: KindTab]
}>()

function select(value: KindTab) {
  if (props.disabled) return
  emit('update:modelValue', value)
}
</script>

<template>
  <div class="ui-kind-tabs" role="tablist" aria-label="Тип записи">
    <button
      class="ui-kind-tabs__tab"
      type="button"
      role="tab"
      :class="{ 'ui-kind-tabs__tab--active': modelValue === 'recipe' }"
      :aria-selected="modelValue === 'recipe'"
      :disabled="disabled"
      @click="select('recipe')"
    >
      Рецепт
    </button>
    <button
      class="ui-kind-tabs__tab"
      type="button"
      role="tab"
      :class="{ 'ui-kind-tabs__tab--active': modelValue === 'product' }"
      :aria-selected="modelValue === 'product'"
      :disabled="disabled"
      @click="select('product')"
    >
      Продукт
    </button>
  </div>
</template>

<style scoped>
.ui-kind-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4);
  padding-bottom: var(--space-4);
}

.ui-kind-tabs__tab {
  border: none;
  border-radius: var(--radius-8);
  padding: var(--space-8) var(--space-12);
  background: var(--editor-bg-field);
  color: var(--editor-text-secondary);
  font-size: var(--text-meta-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-meta-line);
  cursor: pointer;
}

.ui-kind-tabs__tab--active {
  background: var(--editor-bg-accent-soft);
  color: var(--editor-text-accent);
}

.ui-kind-tabs__tab:disabled {
  cursor: default;
  color: var(--editor-text-disabled);
}
</style>
