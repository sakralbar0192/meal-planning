<script setup lang="ts">
import { computed, onMounted, ref, type ComponentPublicInstance } from 'vue'
import { removeIngredient, upsertIngredient } from '../recipes/recipe-form.ts'
import type { Ingredient } from '../recipes/recipe.ts'
import UiIngredientEditor from './ui/UiIngredientEditor.vue'
import UiIngredientRow from './ui/UiIngredientRow.vue'
import UiTextButton from './ui/UiTextButton.vue'

type IngredientPanel = { kind: 'add' } | { kind: 'edit'; id: string }

const ingredients = defineModel<Ingredient[]>({ required: true })

const props = withDefaults(
  defineProps<{
    disabled?: boolean
    error?: string
    startWithAdd?: boolean
    nameSuggestions?: readonly string[]
    unitSuggestions?: readonly string[]
  }>(),
  {
    disabled: false,
    error: undefined,
    startWithAdd: false,
    nameSuggestions: () => [],
    unitSuggestions: () => [],
  },
)

const panel = ref<IngredientPanel | null>(null)
type IngredientEditorExpose = { flushForSubmit: () => boolean | Promise<boolean> }

const ingredientEditor = ref<IngredientEditorExpose | null>(null)

const editingIngredient = computed(() => {
  const current = panel.value
  if (current?.kind !== 'edit') return undefined
  return ingredients.value.find((item) => item.id === current.id)
})

const showEmpty = computed(() => ingredients.value.length === 0 && panel.value === null)

function ensureStartAdd() {
  if (props.startWithAdd && ingredients.value.length === 0 && panel.value === null) {
    panel.value = { kind: 'add' }
  }
}

onMounted(() => {
  ensureStartAdd()
})

function bindIngredientEditor(el: Element | ComponentPublicInstance | null) {
  if (el === null) {
    ingredientEditor.value = null
    return
  }
  ingredientEditor.value =
    typeof el === 'object' && 'flushForSubmit' in el ? (el as IngredientEditorExpose) : null
}

function openAdd() {
  if (props.disabled || panel.value !== null) return
  panel.value = { kind: 'add' }
}

function openEdit(id: string) {
  if (props.disabled || panel.value !== null) return
  panel.value = { kind: 'edit', id }
}

function closePanel() {
  panel.value = null
}

function saveIngredient(ingredient: Ingredient) {
  ingredients.value = upsertIngredient(ingredients.value, ingredient)
  panel.value = null
}

function deleteIngredient() {
  if (panel.value?.kind !== 'edit') return
  ingredients.value = removeIngredient(ingredients.value, panel.value.id)
  panel.value = null
}

function isEditingRow(id: string): boolean {
  return panel.value?.kind === 'edit' && panel.value.id === id
}

function flushForSubmit(): boolean | Promise<boolean> {
  if (panel.value === null) return true
  if (ingredientEditor.value === null) return false
  return ingredientEditor.value.flushForSubmit()
}

function resetPanel() {
  panel.value = null
}

defineExpose({ flushForSubmit, resetPanel, ensureStartAdd })
</script>

<template>
  <section class="recipe-ingredients-form">
    <div class="recipe-ingredients-form__header">
      <h2 class="recipe-ingredients-form__title">Ингредиенты</h2>
      <UiTextButton :disabled="disabled || panel !== null" @click="openAdd">
        + Ингредиент
      </UiTextButton>
    </div>
    <p v-if="error" class="recipe-ingredients-form__error">{{ error }}</p>
    <div class="recipe-ingredients-form__list">
      <template v-for="ingredient in ingredients" :key="ingredient.id">
        <UiIngredientEditor
          v-if="isEditingRow(ingredient.id)"
          :ref="bindIngredientEditor"
          mode="edit"
          :ingredient="editingIngredient"
          :disabled="disabled"
          :name-suggestions="nameSuggestions"
          :unit-suggestions="unitSuggestions"
          @cancel="closePanel"
          @save="saveIngredient"
          @remove="deleteIngredient"
        />
        <UiIngredientRow
          v-else
          :name="ingredient.name"
          :amount="ingredient.amount"
          edit
          :disabled="disabled || panel !== null"
          @edit="openEdit(ingredient.id)"
        />
      </template>
      <UiIngredientEditor
        v-if="panel?.kind === 'add'"
        :ref="bindIngredientEditor"
        mode="add"
        :disabled="disabled"
        :name-suggestions="nameSuggestions"
        :unit-suggestions="unitSuggestions"
        @cancel="closePanel"
        @save="saveIngredient"
      />
      <div v-else-if="showEmpty" class="recipe-ingredients-form__empty">
        Добавьте первый ингредиент
      </div>
    </div>
  </section>
</template>

<style scoped>
.recipe-ingredients-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
  padding: var(--space-16);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
  overflow: visible;
}

.recipe-ingredients-form__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-12);
}

.recipe-ingredients-form__title {
  margin: 0;
  font-size: var(--text-title-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-title-line);
  color: var(--editor-text-primary);
}

.recipe-ingredients-form__error {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-danger);
}

.recipe-ingredients-form__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
  overflow: visible;
}

.recipe-ingredients-form__empty {
  padding: var(--space-12);
  border-radius: var(--radius-8);
  background: var(--editor-bg-field);
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-placeholder);
}
</style>
