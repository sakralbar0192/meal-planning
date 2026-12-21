<script setup lang="ts">
withDefaults(
  defineProps<{
    active?: 'recipes' | 'plan' | 'shopping' | 'family'
  }>(),
  {
    active: 'recipes',
  },
)
</script>

<template>
  <nav class="ui-tab-bar" aria-label="Разделы">
    <router-link
      class="ui-tab-bar__item"
      :class="{ 'ui-tab-bar__item--active': active === 'recipes' }"
      to="/"
    >
      Рецепты
    </router-link>
    <router-link
      class="ui-tab-bar__item"
      :class="{ 'ui-tab-bar__item--active': active === 'plan' }"
      to="/plan"
    >
      План
    </router-link>
    <router-link
      class="ui-tab-bar__item"
      :class="{ 'ui-tab-bar__item--active': active === 'shopping' }"
      to="/shopping"
    >
      Покупки
    </router-link>
    <router-link
      class="ui-tab-bar__item"
      :class="{ 'ui-tab-bar__item--active': active === 'family' }"
      to="/family"
    >
      Семья
    </router-link>
  </nav>
</template>

<style scoped>
.ui-tab-bar {
  display: flex;
  gap: var(--space-8);
  padding: var(--space-8) var(--space-16);
  border-top: var(--stroke-1) solid var(--editor-border-subtle);
  background: var(--editor-bg-surface);
}

.ui-tab-bar__item {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 48px;
  border-radius: var(--radius-12);
  font-size: var(--text-button-size);
  font-weight: var(--text-button-weight);
  line-height: var(--text-button-line);
  color: var(--editor-text-secondary);
  text-decoration: none;
}

.ui-tab-bar__item--active {
  background: var(--editor-bg-accent-soft);
  color: var(--editor-text-accent);
}
</style>
