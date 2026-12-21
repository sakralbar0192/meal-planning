<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppFrame from '../layout/AppFrame.vue'
import type { AppLayout } from '../layout/AppFrame.vue'
import { deleteRecipe } from '../recipes/recipe-collection.ts'
import { deleteConfirmText } from '../recipes/recipe.ts'
import type { Recipe } from '../recipes/recipe.ts'
import { getRecipe, RecipesApiError } from '../recipes/recipes-api.ts'
import { servingsLabel, timeLabel } from '../recipes/recipe-list.ts'
import { recipeNutritionView } from '../recipes/recipe-nutrition.ts'
import SourceBadge from './ui/SourceBadge.vue'
import UiButton from './ui/UiButton.vue'
import UiConfirmDialog from './ui/UiConfirmDialog.vue'
import UiIngredientRow from './ui/UiIngredientRow.vue'
import UiStepRow from './ui/UiStepRow.vue'
import UiTextButton from './ui/UiTextButton.vue'

const props = defineProps<{
  id: string
}>()

const router = useRouter()

const recipe = ref<Recipe | null>(null)
const loading = ref(false)
const loadError = ref('')
const confirming = ref(false)
const deleting = ref(false)
const deleteError = ref('')

let loadSequence = 0

const time = computed(() => (recipe.value ? timeLabel(recipe.value.minutes) : ''))
const servings = computed(() => (recipe.value ? servingsLabel(recipe.value.servings) : ''))
const confirmText = computed(() => (recipe.value ? deleteConfirmText(recipe.value.title) : ''))
const deleteLabel = computed(() => (deleting.value ? 'Удаление…' : 'Удалить рецепт'))
const nutrition = computed(() =>
  recipe.value ? recipeNutritionView(recipe.value.ingredients, recipe.value.servings) : null,
)

watch(
  () => props.id,
  (id) => {
    void load(id)
  },
  { immediate: true },
)

async function load(id: string) {
  const sequence = ++loadSequence
  loading.value = true
  loadError.value = ''
  recipe.value = null
  confirming.value = false
  deleting.value = false
  deleteError.value = ''
  try {
    const loaded = await getRecipe(id)
    if (sequence !== loadSequence) return
    recipe.value = loaded
  } catch (error) {
    if (sequence !== loadSequence) return
    if (error instanceof RecipesApiError && error.status === 404) {
      void router.replace('/')
      return
    }
    loadError.value = error instanceof Error ? error.message : 'Не удалось загрузить рецепт'
  } finally {
    if (sequence === loadSequence) loading.value = false
  }
}

function openConfirm() {
  if (deleting.value) return
  deleteError.value = ''
  confirming.value = true
}

function closeConfirm() {
  if (deleting.value) return
  confirming.value = false
}

function onEscape(event: KeyboardEvent) {
  if (event.key === 'Escape') closeConfirm()
}

watch(confirming, (open) => {
  if (open) window.addEventListener('keydown', onEscape)
  else window.removeEventListener('keydown', onEscape)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onEscape)
})

async function confirmDelete() {
  if (deleting.value) return
  deleting.value = true
  deleteError.value = ''
  try {
    await deleteRecipe(props.id)
    void router.push('/')
  } catch (error) {
    deleting.value = false
    deleteError.value = error instanceof Error ? error.message : 'Не удалось удалить рецепт'
  }
}

function goEdit() {
  if (deleting.value) return
  void router.push(`/recipes/${props.id}/edit`)
}

function goPlan() {
  if (deleting.value || !recipe.value) return
  void router.push(`/recipes/${props.id}/plan`)
}

function columns(layout: AppLayout): boolean {
  return layout !== 'phone'
}

function dialogLayout(layout: AppLayout): 'Stacked' | 'Inline' {
  return layout === 'phone' ? 'Stacked' : 'Inline'
}
</script>

<template>
  <AppFrame title="" nav-active="recipes" :show-tab-bar="false">
    <template #header="{ layout }">
      <div class="recipe-detail__bar" :class="`recipe-detail__bar--${layout}`">
        <router-link class="recipe-detail__back" to="/">‹ Рецепты</router-link>
        <UiTextButton :disabled="deleting || !recipe" @click="goEdit">Изменить</UiTextButton>
      </div>
    </template>
    <template #default="{ layout }">
      <p v-if="loading" class="recipe-detail__status">Загрузка…</p>
      <p v-else-if="loadError" class="recipe-detail__error">{{ loadError }}</p>
      <div v-else-if="recipe" class="recipe-detail" :class="`recipe-detail--${layout}`">
        <section class="recipe-detail__hero">
          <h1 class="recipe-detail__title">{{ recipe.title }}</h1>
          <p v-if="recipe.description" class="recipe-detail__desc">{{ recipe.description }}</p>
          <div class="recipe-detail__chips">
            <span class="recipe-detail__chip recipe-detail__chip--time">{{ time }}</span>
            <span class="recipe-detail__chip recipe-detail__chip--servings">{{ servings }}</span>
          </div>
        </section>
        <section
          v-if="nutrition"
          class="recipe-detail__nutrition"
          :class="`recipe-detail__nutrition--${layout}`"
        >
          <div class="recipe-detail__nutrition-head">
            <h2 class="recipe-detail__heading">Питательность</h2>
            <SourceBadge v-if="nutrition.badge" :source="nutrition.badge" />
          </div>
          <div class="recipe-detail__totals">
            <div class="recipe-detail__total recipe-detail__total--dish">
              <span class="recipe-detail__total-label">На блюдо</span>
              <span class="recipe-detail__total-kcal">{{ nutrition.dishKcal }}</span>
              <span class="recipe-detail__total-macros">{{ nutrition.dishMacros }}</span>
            </div>
            <div class="recipe-detail__total recipe-detail__total--portion">
              <span class="recipe-detail__total-label">На порцию</span>
              <span class="recipe-detail__total-kcal">{{ nutrition.portionKcal }}</span>
              <span class="recipe-detail__total-macros">{{ nutrition.portionMacros }}</span>
            </div>
          </div>
          <p class="recipe-detail__nutrition-note">{{ nutrition.note }}</p>
        </section>
        <div
          class="recipe-detail__columns"
          :class="{ 'recipe-detail__columns--split': columns(layout) }"
        >
          <section class="recipe-detail__section">
            <h2 class="recipe-detail__heading">Ингредиенты</h2>
            <UiIngredientRow
              v-for="ingredient in recipe.ingredients"
              :key="ingredient.id"
              :name="ingredient.name"
              :amount="ingredient.amount"
            />
          </section>
          <section class="recipe-detail__section">
            <h2 class="recipe-detail__heading">Приготовление</h2>
            <UiStepRow
              v-for="(step, index) in recipe.steps"
              :key="step.id"
              :number="index + 1"
              :text="step.text"
            />
          </section>
        </div>
        <div
          class="recipe-detail__actions"
          :class="{ 'recipe-detail__actions--hug': layout === 'desktop' }"
        >
          <UiButton :disabled="deleting" @click="goPlan">В план</UiButton>
          <UiButton variant="DangerSoft" :loading="deleting" @click="openConfirm">
            {{ deleteLabel }}
          </UiButton>
        </div>
      </div>
      <div
        v-if="confirming && recipe"
        class="recipe-detail__overlay"
        :class="`recipe-detail__overlay--${layout}`"
      >
        <UiConfirmDialog
          title="Удалить рецепт?"
          :body="confirmText"
          :layout="dialogLayout(layout)"
          :loading="deleting"
          :error="deleteError"
          @cancel="closeConfirm"
          @confirm="confirmDelete"
        />
      </div>
    </template>
  </AppFrame>
</template>

<style scoped>
.recipe-detail__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-16);
}
.recipe-detail__bar--phone {
  padding: var(--space-16) var(--space-20);
}
.recipe-detail__bar--tablet {
  padding: var(--space-16) var(--space-32);
}
.recipe-detail__back {
  border: var(--stroke-2) solid transparent;
  border-radius: var(--radius-4);
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
  text-decoration: none;
}
.recipe-detail__back:focus-visible {
  border-color: var(--editor-border-strong);
}

.recipe-detail__status,
.recipe-detail__error {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
}
.recipe-detail__error {
  color: var(--editor-text-danger);
}

.recipe-detail {
  display: flex;
  flex-direction: column;
}
.recipe-detail--phone,
.recipe-detail--tablet {
  gap: var(--space-16);
}
.recipe-detail--desktop {
  gap: var(--space-20);
}
.recipe-detail__hero,
.recipe-detail__section,
.recipe-detail__nutrition {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
}
.recipe-detail__hero {
  box-shadow: var(--shadow-lift);
}
.recipe-detail--phone .recipe-detail__hero {
  padding: var(--space-20);
}
.recipe-detail--tablet .recipe-detail__hero,
.recipe-detail--desktop .recipe-detail__hero {
  padding: var(--space-24);
}
.recipe-detail--phone .recipe-detail__section,
.recipe-detail--tablet .recipe-detail__section,
.recipe-detail__nutrition--phone,
.recipe-detail__nutrition--tablet {
  padding: var(--space-16);
}
.recipe-detail--desktop .recipe-detail__section,
.recipe-detail__nutrition--desktop {
  padding: var(--space-20);
}

.recipe-detail__title,
.recipe-detail__desc,
.recipe-detail__heading {
  margin: 0;
}
.recipe-detail__title {
  font-size: var(--text-display-size);
  font-weight: var(--text-display-weight);
  line-height: var(--text-display-line);
  color: var(--editor-text-primary);
}
.recipe-detail__desc {
  font-size: var(--text-body-size);
  font-weight: var(--text-body-weight);
  line-height: var(--text-body-line);
  color: var(--editor-text-secondary);
}
.recipe-detail__heading {
  font-size: var(--text-title-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-title-line);
  color: var(--editor-text-primary);
}

.recipe-detail__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-8);
}
.recipe-detail__chip {
  padding: var(--space-8) var(--space-12);
  border-radius: var(--radius-8);
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
}
.recipe-detail__chip--time {
  background: var(--editor-bg-accent-soft);
  color: var(--editor-text-accent);
}
.recipe-detail__chip--servings {
  background: var(--editor-bg-muted);
  color: var(--editor-text-secondary);
}

.recipe-detail__nutrition-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-12);
}
.recipe-detail__totals {
  display: flex;
  gap: var(--space-12);
}
.recipe-detail__total {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
  padding: var(--space-12);
  border-radius: var(--radius-8);
}
.recipe-detail__total--dish {
  background: var(--editor-bg-field);
}
.recipe-detail__total--portion {
  background: var(--editor-bg-accent-soft);
}
.recipe-detail__total-label,
.recipe-detail__total-macros,
.recipe-detail__nutrition-note {
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
}
.recipe-detail__total-label,
.recipe-detail__total-macros {
  color: var(--editor-text-secondary);
}
.recipe-detail__total-kcal {
  font-size: var(--text-title-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-title-line);
  color: var(--editor-text-primary);
}
.recipe-detail__nutrition-note {
  margin: 0;
  color: var(--editor-text-placeholder);
}

.recipe-detail__columns {
  display: flex;
  flex-direction: column;
  gap: var(--space-16);
}
.recipe-detail__columns--split {
  flex-direction: row;
  align-items: flex-start;
}
.recipe-detail__columns--split .recipe-detail__section {
  flex: 1;
  min-width: 0;
}
.recipe-detail__actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
}
.recipe-detail__actions :deep(.ui-button) {
  width: 100%;
}
.recipe-detail__actions--hug {
  flex-direction: row;
  justify-content: flex-start;
  flex-wrap: wrap;
}
.recipe-detail__actions--hug :deep(.ui-button) {
  width: auto;
}

.recipe-detail__overlay {
  position: fixed;
  inset: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-24);
  background: var(--editor-bg-overlay);
}

.recipe-detail__overlay--phone :deep(.ui-confirm-dialog) {
  width: 100%;
}

.recipe-detail__overlay--tablet :deep(.ui-confirm-dialog) {
  width: 400px;
}

.recipe-detail__overlay--desktop :deep(.ui-confirm-dialog) {
  width: 440px;
}
</style>
