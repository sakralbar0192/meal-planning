<script setup lang="ts">
withDefaults(
  defineProps<{
    label: string
    selected?: boolean
    disabled?: boolean
  }>(),
  {
    selected: false,
    disabled: false,
  },
)

const emit = defineEmits<{
  select: []
}>()
</script>

<template>
  <button
    class="ui-slot-chip"
    :class="{ 'ui-slot-chip--selected': selected }"
    type="button"
    :disabled="disabled"
    @click="emit('select')"
  >
    {{ label }}
  </button>
</template>

<style scoped>
.ui-slot-chip {
  padding: var(--space-8) var(--space-12);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-8);
  background: var(--editor-bg-surface);
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
  cursor: pointer;
}

.ui-slot-chip--selected {
  border-color: var(--editor-border-strong);
  background: var(--editor-bg-accent-soft);
  color: var(--editor-text-accent);
}

.ui-slot-chip:disabled {
  cursor: default;
  color: var(--editor-text-disabled);
}
</style>
