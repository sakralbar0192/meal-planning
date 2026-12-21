<script setup lang="ts">
withDefaults(
  defineProps<{
    appName?: string
    tagline?: string
    active?: 'recipes' | 'plan' | 'shopping' | 'family'
  }>(),
  {
    appName: 'Family Meal',
    tagline: 'Семейные рецепты',
    active: 'recipes',
  },
)
</script>

<template>
  <aside class="ui-sidebar">
    <div class="ui-sidebar__brand">
      <p class="ui-sidebar__app">{{ appName }}</p>
      <p class="ui-sidebar__tagline">{{ tagline }}</p>
    </div>
    <nav class="ui-sidebar__nav" aria-label="Разделы">
      <router-link
        class="ui-sidebar__link"
        :class="{ 'ui-sidebar__link--active': active === 'recipes' }"
        to="/"
      >
        Рецепты
      </router-link>
      <router-link
        class="ui-sidebar__link"
        :class="{ 'ui-sidebar__link--active': active === 'plan' }"
        to="/plan"
      >
        План
      </router-link>
      <router-link
        class="ui-sidebar__link"
        :class="{ 'ui-sidebar__link--active': active === 'shopping' }"
        to="/shopping"
      >
        Покупки
      </router-link>
      <router-link
        class="ui-sidebar__link"
        :class="{ 'ui-sidebar__link--active': active === 'family' }"
        to="/family"
      >
        Семья
      </router-link>
    </nav>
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
  flex-direction: column;
  gap: var(--space-8);
}

.ui-sidebar__link {
  display: flex;
  padding: var(--space-12);
  border-radius: var(--radius-8);
  font-size: var(--text-button-size);
  font-weight: var(--text-button-weight);
  line-height: var(--text-button-line);
  color: var(--editor-text-secondary);
  text-decoration: none;
}

.ui-sidebar__link--active {
  background: var(--editor-bg-accent-soft);
  color: var(--editor-text-accent);
}

.ui-sidebar__link:hover:not(.ui-sidebar__link--active) {
  background: var(--editor-bg-surface-hover);
}
</style>
