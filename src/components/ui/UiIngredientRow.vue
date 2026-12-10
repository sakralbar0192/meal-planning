<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    name: string
    amount: string
    edit?: boolean
    disabled?: boolean
  }>(),
  {
    edit: false,
    disabled: false,
  },
)

const emit = defineEmits<{
  edit: []
}>()

function onEdit() {
  if (props.disabled) return
  emit('edit')
}
</script>

<template>
  <div class="ui-ingredient-row">
    <div class="ui-ingredient-row__body">
      <span class="ui-ingredient-row__name">{{ name }}</span>
      <span class="ui-ingredient-row__amount">{{ amount }}</span>
    </div>
    <button
      v-if="edit"
      class="ui-ingredient-row__edit"
      type="button"
      aria-label="Изменить ингредиент"
      :disabled="disabled"
      @click="onEdit"
    >
      <svg
        class="ui-ingredient-row__icon"
        width="18"
        height="18"
        viewBox="0 0 18 18"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M11.25 3.7498L14.25 6.7498M15.8805 5.1088C16.277 4.71236 16.4998 4.17465 16.4999 3.61394C16.4999 3.05323 16.2773 2.51545 15.8808 2.11892C15.4844 1.72239 14.9467 1.49958 14.386 1.49951C13.8253 1.49944 13.2875 1.72212 12.891 2.11855L2.88145 12.1303C2.70732 12.3039 2.57854 12.5177 2.50645 12.7528L1.5157 16.0168C1.49632 16.0817 1.49485 16.1506 1.51146 16.2162C1.52807 16.2818 1.56214 16.3417 1.61005 16.3895C1.65796 16.4374 1.71792 16.4713 1.78357 16.4879C1.84922 16.5044 1.91812 16.5028 1.98295 16.4833L5.2477 15.4933C5.48258 15.4219 5.69633 15.2939 5.8702 15.1205L15.8805 5.1088Z"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
  </div>
</template>

<style scoped>
.ui-ingredient-row {
  display: flex;
  align-items: center;
  gap: var(--space-8);
}

.ui-ingredient-row__body {
  display: flex;
  flex: 1;
  align-items: center;
  gap: var(--space-8);
  min-width: 0;
  padding: var(--space-12);
  border-radius: var(--radius-8);
  background: var(--editor-bg-field);
}

.ui-ingredient-row__name {
  flex: 1;
  min-width: 0;
  font-size: var(--text-body-size);
  font-weight: var(--text-body-weight);
  line-height: var(--text-body-line);
  color: var(--editor-text-primary);
}

.ui-ingredient-row__amount {
  flex-shrink: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
  white-space: nowrap;
}

.ui-ingredient-row__edit {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  padding: 0;
  border: var(--stroke-2) solid transparent;
  border-radius: var(--radius-4);
  color: var(--editor-text-secondary);
}

.ui-ingredient-row__edit:hover:not(:disabled) {
  color: var(--editor-text-primary);
}

.ui-ingredient-row__edit:focus-visible {
  border-color: var(--editor-border-strong);
}

.ui-ingredient-row__edit:disabled {
  color: var(--editor-text-disabled);
  cursor: not-allowed;
}

.ui-ingredient-row__icon {
  display: block;
}
</style>
