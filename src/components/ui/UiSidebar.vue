<script setup lang="ts">
withDefaults(
  defineProps<{
    appName?: string
    tagline?: string
    navLabel?: string
  }>(),
  {
    appName: 'Family Meal',
    tagline: 'Семейные рецепты',
    navLabel: 'Рецепты',
  },
)
</script>

<template>
  <aside class="ui-sidebar">
    <div class="ui-sidebar__brand">
      <p class="ui-sidebar__app">{{ appName }}</p>
      <p class="ui-sidebar__tagline">{{ tagline }}</p>
    </div>
    <div class="ui-sidebar__nav">
      <span class="ui-sidebar__nav-label">{{ navLabel }}</span>
    </div>
  </aside>
</template>

<style scoped>
.ui-sidebar {
  display: flex;
  flex-direction: column;
  gap: var(--space-24);
  width: 240px;
  height: 100%;
  padding: var(--space-24);
  border-right: var(--stroke-1) solid var(--editor-border-subtle);
  background: var(--editor-bg-surface);
}

.ui-sidebar__brand {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.ui-sidebar__app,
.ui-sidebar__tagline {
  margin: 0;
}

.ui-sidebar__app {
  font-size: var(--text-label-size);
  font-weight: var(--text-label-weight);
  line-height: var(--text-label-line);
  letter-spacing: var(--text-label-tracking);
  text-transform: uppercase;
  color: var(--editor-text-accent);
}

.ui-sidebar__tagline {
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
}

.ui-sidebar__nav {
  display: flex;
  padding: var(--space-12);
  border-radius: var(--radius-8);
  background: var(--editor-bg-accent-soft);
}

.ui-sidebar__nav-label {
  font-size: var(--text-button-size);
  font-weight: var(--text-button-weight);
  line-height: var(--text-button-line);
  color: var(--editor-text-accent);
}
</style>
