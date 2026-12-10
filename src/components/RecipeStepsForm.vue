<script setup lang="ts">
import { computed, ref, type ComponentPublicInstance } from 'vue'
import { removeStep, upsertStep } from '../recipes/recipe-form.ts'
import type { Step } from '../recipes/recipe.ts'
import UiStepEditor from './ui/UiStepEditor.vue'
import UiStepRow from './ui/UiStepRow.vue'
import UiTextButton from './ui/UiTextButton.vue'

type StepPanel = { kind: 'add' } | { kind: 'edit'; id: string }

const steps = defineModel<Step[]>({ required: true })

const props = defineProps<{
  disabled?: boolean
  error?: string
}>()

const panel = ref<StepPanel | null>(null)
type StepEditorExpose = { flushForSubmit: () => boolean }

const stepEditor = ref<StepEditorExpose | null>(null)

const editingStep = computed(() => {
  const current = panel.value
  if (current?.kind !== 'edit') return undefined
  return steps.value.find((item) => item.id === current.id)
})

const showEmpty = computed(() => steps.value.length === 0 && panel.value === null)

function bindStepEditor(el: Element | ComponentPublicInstance | null) {
  if (el === null) {
    stepEditor.value = null
    return
  }
  stepEditor.value =
    typeof el === 'object' && 'flushForSubmit' in el ? (el as StepEditorExpose) : null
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

function saveStep(step: Step) {
  steps.value = upsertStep(steps.value, step)
  panel.value = null
}

function deleteStep() {
  if (panel.value?.kind !== 'edit') return
  steps.value = removeStep(steps.value, panel.value.id)
  panel.value = null
}

function isEditingRow(id: string): boolean {
  return panel.value?.kind === 'edit' && panel.value.id === id
}

function flushForSubmit(): boolean {
  if (panel.value === null) return true
  if (stepEditor.value === null) return false
  return stepEditor.value.flushForSubmit()
}

function resetPanel() {
  panel.value = null
}

defineExpose({ flushForSubmit, resetPanel })
</script>

<template>
  <section class="recipe-steps-form">
    <div class="recipe-steps-form__header">
      <h2 class="recipe-steps-form__title">Приготовление</h2>
      <UiTextButton :disabled="disabled || panel !== null" @click="openAdd">+ Шаг</UiTextButton>
    </div>
    <p v-if="error" class="recipe-steps-form__error">{{ error }}</p>
    <div class="recipe-steps-form__list">
      <template v-for="(step, index) in steps" :key="step.id">
        <UiStepEditor
          v-if="isEditingRow(step.id)"
          :ref="bindStepEditor"
          mode="edit"
          :step="editingStep"
          :disabled="disabled"
          @cancel="closePanel"
          @save="saveStep"
          @remove="deleteStep"
        />
        <UiStepRow
          v-else
          :number="index + 1"
          :text="step.text"
          selectable
          :disabled="disabled || panel !== null"
          @select="openEdit(step.id)"
        />
      </template>
      <UiStepEditor
        v-if="panel?.kind === 'add'"
        :ref="bindStepEditor"
        mode="add"
        :disabled="disabled"
        @cancel="closePanel"
        @save="saveStep"
      />
      <div v-else-if="showEmpty" class="recipe-steps-form__empty">
        Добавьте первый шаг приготовления
      </div>
    </div>
  </section>
</template>

<style scoped>
.recipe-steps-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
  padding: var(--space-16);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
}

.recipe-steps-form__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-12);
}

.recipe-steps-form__title {
  margin: 0;
  font-size: var(--text-title-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-title-line);
  color: var(--editor-text-primary);
}

.recipe-steps-form__error {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-danger);
}

.recipe-steps-form__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
}

.recipe-steps-form__empty {
  padding: var(--space-12);
  border-radius: var(--radius-8);
  background: var(--editor-bg-field);
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-placeholder);
}
</style>
