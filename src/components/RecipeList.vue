<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppFrame from '../layout/AppFrame.vue'
import type { AppLayout } from '../layout/AppFrame.vue'
import {
  DEFAULT_PAGE_SIZE,
  loadRecipes,
  recipeCollection,
} from '../recipes/recipe-collection.ts'
import { listStatus, recipeMeta } from '../recipes/recipe-list.ts'
import UiButton from './ui/UiButton.vue'
import UiRecipeCard from './ui/UiRecipeCard.vue'
import UiSearch from './ui/UiSearch.vue'

const SEARCH_DEBOUNCE_MS = 300

const router = useRouter()
const query = ref(recipeCollection.q)

let debounceTimer: number | undefined

onMounted(() => {
  void loadRecipes({ pageSize: DEFAULT_PAGE_SIZE }).catch(() => undefined)
})

watch(query, (value) => {
  if (debounceTimer !== undefined) window.clearTimeout(debounceTimer)
  debounceTimer = window.setTimeout(() => {
    void loadRecipes({ q: value, page: 1, pageSize: DEFAULT_PAGE_SIZE }).catch(() => undefined)
  }, SEARCH_DEBOUNCE_MS)
})

onUnmounted(() => {
  if (debounceTimer !== undefined) window.clearTimeout(debounceTimer)
})

const status = computed(() => listStatus(recipeCollection.total, recipeCollection.q, false))

const desktopLabel = computed(
  () => listStatus(recipeCollection.total, recipeCollection.q, true).label,
)

const emptyHint = computed(() => (status.value.kind === 'empty' ? status.value.hint : ''))

const pageCount = computed(() =>
  Math.max(1, Math.ceil(recipeCollection.total / recipeCollection.pageSize) || 1),
)

const canPrev = computed(() => recipeCollection.page > 1)
const canNext = computed(() => recipeCollection.page < pageCount.value)
const showPager = computed(() => recipeCollection.total > recipeCollection.pageSize)
const showInitialLoading = computed(
  () => recipeCollection.loading && recipeCollection.items.length === 0 && !recipeCollection.error,
)
const showRefreshing = computed(() => recipeCollection.loading && recipeCollection.items.length > 0)
const showContent = computed(() => !showInitialLoading.value && !recipeCollection.error)

function cardLayout(layout: AppLayout): 'Row' | 'Tile' | 'Panel' {
  if (layout === 'desktop') return 'Tile'
  if (layout === 'tablet') return 'Panel'
  return 'Row'
}

function openRecipe(id: string) {
  void router.push(`/recipes/${id}`)
}

function openCreate() {
  void router.push('/recipes/new')
}

function goPrev() {
  if (!canPrev.value || recipeCollection.loading) return
  void loadRecipes({
    page: recipeCollection.page - 1,
    pageSize: DEFAULT_PAGE_SIZE,
  }).catch(() => undefined)
}

function goNext() {
  if (!canNext.value || recipeCollection.loading) return
  void loadRecipes({
    page: recipeCollection.page + 1,
    pageSize: DEFAULT_PAGE_SIZE,
  }).catch(() => undefined)
}
</script>

<template>
  <AppFrame title="Рецепты" :subtitle="desktopLabel" nav-active="recipes">
    <template #action="{ layout }">
      <UiButton @click="openCreate">{{
        layout === 'phone' ? '+ Новый' : '+ Новый рецепт'
      }}</UiButton>
    </template>
    <template #extra>
      <UiSearch v-model="query" />
    </template>
    <template #default="{ layout }">
      <div class="recipe-list" :class="`recipe-list--${layout}`">
        <p v-if="layout !== 'desktop'" class="recipe-list__status">{{ status.label }}</p>
        <p v-if="showInitialLoading || showRefreshing" class="recipe-list__status">Загрузка…</p>
        <p v-if="recipeCollection.error" class="recipe-list__error">
          {{ recipeCollection.error }}
        </p>
        <template v-if="showContent">
          <p v-if="emptyHint" class="recipe-list__status">{{ emptyHint }}</p>
          <div v-if="status.kind === 'filled'" class="recipe-list__grid">
            <UiRecipeCard
              v-for="recipe in recipeCollection.items"
              :key="recipe.id"
              :title="recipe.title"
              :meta="recipeMeta(recipe)"
              :layout="cardLayout(layout)"
              @click="openRecipe(recipe.id)"
            />
          </div>
          <div v-if="showPager" class="recipe-list__pager">
            <button
              class="recipe-list__page-btn"
              type="button"
              :disabled="!canPrev || recipeCollection.loading"
              @click="goPrev"
            >
              Назад
            </button>
            <span class="recipe-list__page-label">
              {{ recipeCollection.page }} / {{ pageCount }}
            </span>
            <button
              class="recipe-list__page-btn"
              type="button"
              :disabled="!canNext || recipeCollection.loading"
              @click="goNext"
            >
              Вперёд
            </button>
          </div>
        </template>
      </div>
    </template>
  </AppFrame>
</template>

<style scoped>
.recipe-list {
  display: flex;
  flex-direction: column;
}

.recipe-list--phone {
  gap: var(--space-12);
}

.recipe-list--tablet {
  gap: var(--space-16);
}

.recipe-list__status,
.recipe-list__error,
.recipe-list__page-label {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
}

.recipe-list__error {
  color: var(--editor-text-danger);
}

.recipe-list__grid {
  display: grid;
  gap: var(--space-12);
}

.recipe-list--tablet .recipe-list__grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.recipe-list--desktop .recipe-list__grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-16);
}

.recipe-list__pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-16);
  margin-top: var(--space-8);
}

.recipe-list__page-btn {
  border: var(--stroke-2) solid transparent;
  border-radius: var(--radius-4);
  font-size: var(--text-button-size);
  font-weight: var(--text-button-weight);
  line-height: var(--text-button-line);
  color: var(--editor-text-accent);
  background: transparent;
}

.recipe-list__page-btn:hover:not(:disabled) {
  color: var(--editor-text-accent-hover);
}

.recipe-list__page-btn:disabled {
  color: var(--editor-text-disabled);
  cursor: not-allowed;
}

.recipe-list__page-btn:focus-visible {
  border-color: var(--editor-border-strong);
}
</style>
