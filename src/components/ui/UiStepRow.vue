<script setup lang="ts">
defineProps<{
  number: number
  text: string
}>()
</script>

<template>
  <div class="ui-step-row">
    <span class="ui-step-row__badge">{{ number }}</span>
    <span class="ui-step-row__text">{{ text }}</span>
  </div>
</template>

<style scoped>
.ui-step-row {
  display: flex;
  align-items: flex-start;
  gap: var(--space-12);
}

.ui-step-row__badge {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: var(--radius-4);
  background: var(--editor-bg-accent);
  font-size: var(--text-label-size);
  font-weight: var(--text-label-weight);
  line-height: var(--text-label-line);
  letter-spacing: var(--text-label-tracking);
  color: var(--editor-text-inverse);
}

.ui-step-row__text {
  flex: 1;
  min-width: 0;
  font-size: var(--text-body-size);
  font-weight: var(--text-body-weight);
  line-height: var(--text-body-line);
  color: var(--editor-text-primary);
}
</style>
