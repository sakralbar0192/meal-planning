<script setup lang="ts">
defineProps<{
  name: string
  amount: string
}>()
</script>

<template>
  <div class="ui-ingredient-row">
    <span class="ui-ingredient-row__name">{{ name }}</span>
    <span class="ui-ingredient-row__amount">{{ amount }}</span>
  </div>
</template>

<style scoped>
.ui-ingredient-row {
  display: flex;
  align-items: center;
  gap: var(--space-8);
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
</style>
