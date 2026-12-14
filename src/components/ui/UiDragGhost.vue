<script setup lang="ts">
defineProps<{
  title: string
}>()
</script>

<template>
  <div class="ui-drag-ghost" aria-hidden="true">
    <p class="ui-drag-ghost__title">{{ title }}</p>
  </div>
</template>

<style scoped>
.ui-drag-ghost {
  pointer-events: none;
  width: 180px;
  padding: var(--space-8) var(--space-12);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-8);
  background: var(--editor-bg-surface);
  box-shadow: 0 8px 20px rgb(0 0 0 / 12%);
  opacity: 0.72;
}

.ui-drag-ghost__title {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-primary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
