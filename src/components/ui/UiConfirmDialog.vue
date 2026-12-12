<script setup lang="ts">
import { computed, useId } from 'vue'
import UiButton from './UiButton.vue'

const props = withDefaults(
  defineProps<{
    title: string
    body: string
    layout: 'Stacked' | 'Inline'
    loading?: boolean
    error?: string
  }>(),
  {
    loading: false,
    error: '',
  },
)

const emit = defineEmits<{
  cancel: []
  confirm: []
}>()

const titleId = useId()
const bodyId = useId()
const confirmLabel = computed(() => (props.loading ? 'Удаление…' : 'Удалить'))
</script>

<template>
  <div
    class="ui-confirm-dialog"
    :class="`ui-confirm-dialog--${layout}`"
    role="dialog"
    aria-modal="true"
    :aria-labelledby="titleId"
    :aria-describedby="bodyId"
  >
    <h2 :id="titleId" class="ui-confirm-dialog__title">{{ title }}</h2>
    <p :id="bodyId" class="ui-confirm-dialog__body">{{ body }}</p>
    <p v-if="error" class="ui-confirm-dialog__error">{{ error }}</p>
    <div class="ui-confirm-dialog__actions">
      <UiButton
        class="ui-confirm-dialog__cancel"
        variant="Muted"
        :disabled="loading"
        @click="emit('cancel')"
      >
        Отмена
      </UiButton>
      <UiButton
        class="ui-confirm-dialog__confirm"
        variant="Danger"
        :loading="loading"
        @click="emit('confirm')"
      >
        {{ confirmLabel }}
      </UiButton>
    </div>
  </div>
</template>

<style scoped>
.ui-confirm-dialog {
  display: flex;
  flex-direction: column;
  gap: var(--space-16);
  padding: var(--space-24);
  border-radius: var(--radius-16);
  background: var(--editor-bg-surface);
  box-shadow: var(--shadow-lift);
}

.ui-confirm-dialog__title,
.ui-confirm-dialog__body,
.ui-confirm-dialog__error {
  margin: 0;
}

.ui-confirm-dialog__error {
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-danger);
}

.ui-confirm-dialog__title {
  font-size: var(--text-title-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-title-line);
  color: var(--editor-text-primary);
}

.ui-confirm-dialog__body {
  font-size: var(--text-body-size);
  font-weight: var(--text-body-weight);
  line-height: var(--text-body-line);
  color: var(--editor-text-secondary);
}

.ui-confirm-dialog__actions {
  display: flex;
  gap: var(--space-8);
}

.ui-confirm-dialog--Stacked .ui-confirm-dialog__actions {
  flex-direction: column;
}

.ui-confirm-dialog--Stacked .ui-confirm-dialog__confirm {
  order: -1;
}

.ui-confirm-dialog__actions :deep(.ui-button) {
  flex: 1;
  width: 100%;
}
</style>
