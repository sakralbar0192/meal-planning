<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppFrame from '../layout/AppFrame.vue'
import type { AppLayout } from '../layout/AppFrame.vue'
import { deleteRecipe } from '../recipes/recipe-collection.ts'
import { deleteConfirmText, findRecipe } from '../recipes/recipe.ts'
import type { Recipe } from '../recipes/recipe.ts'
import { servingsLabel, timeLabel } from '../recipes/recipe-list.ts'
import UiButton from './ui/UiButton.vue'
import UiConfirmDialog from './ui/UiConfirmDialog.vue'
import UiIngredientRow from './ui/UiIngredientRow.vue'
import UiStepRow from './ui/UiStepRow.vue'
import UiTextButton from './ui/UiTextButton.vue'

const props = defineProps<{
  id: string
  recipes: readonly Recipe[]
}>()

const router = useRouter()

const recipe = computed(() => findRecipe(props.recipes, props.id))

watch(
  recipe,
  (found) => {
    if (!found) void router.replace('/')
  },
  { immediate: true },
)

const time = computed(() => (recipe.value ? timeLabel(recipe.value.minutes) : ''))
const servings = computed(() => (recipe.value ? servingsLabel(recipe.value.servings) : ''))
const confirmText = computed(() => (recipe.value ? deleteConfirmText(recipe.value.title) : ''))

const confirming = ref(false)
const deleting = ref(false)

const deleteLabel = computed(() => (deleting.value ? 'Удаление…' : 'Удалить рецепт'))

function openConfirm() {
  if (deleting.value) return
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

function confirmDelete() {
  if (deleting.value) return
  deleting.value = true
  deleteRecipe(props.id)
  void router.push('/')
}

function goEdit() {
  if (deleting.value) return
  void router.push(`/recipes/${props.id}/edit`)
}

function columns(layout: AppLayout): boolean {
  return layout !== 'phone'
}

function dialogLayout(layout: AppLayout): 'Stacked' | 'Inline' {
  return layout === 'phone' ? 'Stacked' : 'Inline'
}
</script>

<template>
  <AppFrame v-if="recipe" title="">
    <template #header="{ layout }">
      <div class="recipe-detail__bar" :class="`recipe-detail__bar--${layout}`">
        <router-link class="recipe-detail__back" to="/">‹ Рецепты</router-link>
        <UiTextButton :disabled="deleting" @click="goEdit">Изменить</UiTextButton>
      </div>
    </template>
    <template #default="{ layout }">
      <div class="recipe-detail" :class="`recipe-detail--${layout}`">
        <section class="recipe-detail__hero">
          <h1 class="recipe-detail__title">{{ recipe.title }}</h1>
          <p v-if="recipe.description" class="recipe-detail__desc">{{ recipe.description }}</p>
          <div class="recipe-detail__chips">
            <span class="recipe-detail__chip recipe-detail__chip--time">{{ time }}</span>
            <span class="recipe-detail__chip recipe-detail__chip--servings">{{ servings }}</span>
          </div>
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
          class="recipe-detail__delete"
          :class="{ 'recipe-detail__delete--hug': layout === 'desktop' }"
        >
          <UiButton variant="DangerSoft" :loading="deleting" @click="openConfirm">
            {{ deleteLabel }}
          </UiButton>
        </div>
      </div>
      <div
        v-if="confirming"
        class="recipe-detail__overlay"
        :class="`recipe-detail__overlay--${layout}`"
      >
        <UiConfirmDialog
          title="Удалить рецепт?"
          :body="confirmText"
          :layout="dialogLayout(layout)"
          :loading="deleting"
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
.recipe-detail__section {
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
.recipe-detail--tablet .recipe-detail__section {
  padding: var(--space-16);
}
.recipe-detail--desktop .recipe-detail__section {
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
.recipe-detail__delete {
  display: flex;
}
.recipe-detail__delete :deep(.ui-button) {
  width: 100%;
}
.recipe-detail__delete--hug {
  justify-content: flex-start;
}
.recipe-detail__delete--hug :deep(.ui-button) {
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
