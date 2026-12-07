<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import AppFrame from '../layout/AppFrame.vue'
import type { AppLayout } from '../layout/AppFrame.vue'
import UiButton from './ui/UiButton.vue'
import UiRecipeCard from './ui/UiRecipeCard.vue'
import UiSearch from './ui/UiSearch.vue'
import { filterByTitle, listStatus, recipeMeta } from '../recipes/recipe-list.ts'
import type { Recipe } from '../recipes/recipe.ts'

const props = defineProps<{
  recipes: readonly Recipe[]
}>()

const router = useRouter()
const query = ref('')

const visible = computed(() => filterByTitle(props.recipes, query.value))

const status = computed(() => listStatus(visible.value.length, query.value, false))

const desktopLabel = computed(() => listStatus(visible.value.length, query.value, true).label)

const emptyHint = computed(() => (status.value.kind === 'empty' ? status.value.hint : ''))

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
</script>

<template>
  <AppFrame title="Рецепты" :subtitle="desktopLabel">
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
        <p v-if="emptyHint" class="recipe-list__status">{{ emptyHint }}</p>
        <div v-if="status.kind === 'filled'" class="recipe-list__grid">
          <UiRecipeCard
            v-for="recipe in visible"
            :key="recipe.id"
            :title="recipe.title"
            :meta="recipeMeta(recipe)"
            :layout="cardLayout(layout)"
            @click="openRecipe(recipe.id)"
          />
        </div>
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

.recipe-list__status {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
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
</style>
