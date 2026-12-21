<script setup lang="ts">
import type { SourceBadgeKind } from '../../products/product-nutrition.ts'

const LABELS: Record<SourceBadgeKind, string> = {
  manual: 'Ручной',
  reference: 'Справочник',
  ai: 'AI-оценка',
}

defineProps<{
  source: SourceBadgeKind
}>()
</script>

<template>
  <span class="source-badge" :class="`source-badge--${source}`">{{ LABELS[source] }}</span>
</template>

<style scoped>
.source-badge {
  display: inline-flex;
  align-items: center;
  padding: var(--space-4) var(--space-8);
  border-radius: var(--radius-8);
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  white-space: nowrap;
}

.source-badge--manual {
  background: var(--editor-bg-muted);
  color: var(--editor-text-secondary);
}

.source-badge--reference {
  border: var(--stroke-1) solid var(--editor-border-strong);
  background: var(--editor-bg-accent-soft);
  color: var(--editor-text-accent);
}

.source-badge--ai {
  border: var(--stroke-1) solid var(--editor-border-subtle);
  background: var(--editor-bg-field);
  color: var(--editor-text-secondary);
}
</style>
