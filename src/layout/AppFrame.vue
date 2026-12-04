<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import UiSidebar from '../components/ui/UiSidebar.vue'

export type AppLayout = 'phone' | 'tablet' | 'desktop'

withDefaults(
  defineProps<{
    title: string
    subtitle?: string
    appName?: string
    tagline?: string
    navLabel?: string
  }>(),
  {
    subtitle: '',
    appName: 'Family Meal',
    tagline: 'Семейные рецепты',
    navLabel: 'Рецепты',
  },
)

const tabletQuery = window.matchMedia('(min-width: 768px)')
const desktopQuery = window.matchMedia('(min-width: 1280px)')
const tabletUp = ref(tabletQuery.matches)
const desktop = ref(desktopQuery.matches)

function onTabletChange(event: MediaQueryListEvent) {
  tabletUp.value = event.matches
}

function onDesktopChange(event: MediaQueryListEvent) {
  desktop.value = event.matches
}

onMounted(() => {
  tabletQuery.addEventListener('change', onTabletChange)
  desktopQuery.addEventListener('change', onDesktopChange)
})

onUnmounted(() => {
  tabletQuery.removeEventListener('change', onTabletChange)
  desktopQuery.removeEventListener('change', onDesktopChange)
})

const layout = computed<AppLayout>(() => {
  if (desktop.value) return 'desktop'
  if (tabletUp.value) return 'tablet'
  return 'phone'
})
</script>

<template>
  <div class="app-frame" :class="`app-frame--${layout}`">
    <UiSidebar
      v-if="layout === 'desktop'"
      :app-name="appName"
      :tagline="tagline"
      :nav-label="navLabel"
    />
    <div class="app-frame__main">
      <header class="app-frame__header">
        <slot name="header" :layout="layout">
          <div class="app-frame__page-head">
            <div class="app-frame__title-row">
              <div class="app-frame__titles">
                <p v-if="layout !== 'desktop'" class="app-frame__brand">{{ appName }}</p>
                <h1 class="app-frame__heading">{{ title }}</h1>
                <p v-if="layout === 'desktop' && subtitle" class="app-frame__subtitle">
                  {{ subtitle }}
                </p>
              </div>
              <slot name="action" :layout="layout" />
            </div>
            <slot name="extra" :layout="layout" />
          </div>
        </slot>
      </header>
      <div class="app-frame__body">
        <slot :layout="layout" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.app-frame {
  min-height: 100vh;
  background: var(--editor-bg-canvas);
}

.app-frame--desktop {
  display: flex;
  align-items: stretch;
}

.app-frame.app-frame--desktop :deep(.ui-sidebar) {
  height: auto;
}

.app-frame__main {
  flex: 1;
  min-width: 0;
}

.app-frame--phone .app-frame__header,
.app-frame--tablet .app-frame__header {
  background: var(--editor-bg-surface);
  border-bottom: var(--stroke-1) solid var(--editor-border-subtle);
}

.app-frame__page-head {
  display: flex;
  flex-direction: column;
}

.app-frame--phone .app-frame__page-head {
  gap: var(--space-16);
  padding: var(--space-24) var(--space-20) var(--space-16);
}

.app-frame--tablet .app-frame__page-head {
  gap: var(--space-16);
  padding: var(--space-24) var(--space-32) var(--space-20);
}

.app-frame--desktop .app-frame__main {
  display: flex;
  flex: 0 1 calc(1280px - 240px);
  flex-direction: column;
  gap: var(--space-24);
  margin-inline: auto;
  padding: var(--space-32);
}

.app-frame--desktop .app-frame__page-head {
  gap: var(--space-24);
}

.app-frame__title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-16);
}

.app-frame__titles {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.app-frame__brand,
.app-frame__heading,
.app-frame__subtitle {
  margin: 0;
}

.app-frame__brand {
  font-size: var(--text-label-size);
  font-weight: var(--text-label-weight);
  line-height: var(--text-label-line);
  letter-spacing: var(--text-label-tracking);
  text-transform: uppercase;
  color: var(--editor-text-accent);
}

.app-frame__heading {
  font-size: var(--text-display-size);
  font-weight: var(--text-display-weight);
  line-height: var(--text-display-line);
  color: var(--editor-text-primary);
}

.app-frame__subtitle {
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
}

.app-frame--phone .app-frame__body {
  padding: var(--space-20);
}

.app-frame--tablet .app-frame__body {
  padding: var(--space-32);
}
</style>
