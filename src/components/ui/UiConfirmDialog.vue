<script setup lang="ts">
import { useId } from 'vue'
import UiButton from './UiButton.vue'

defineProps<{
  title: string
  body: string
  layout: 'Stacked' | 'Inline'
}>()

const emit = defineEmits<{
  cancel: []
  confirm: []
}>()

const titleId = useId()
const bodyId = useId()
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
    <div class="ui-confirm-dialog__actions">
      <UiButton class="ui-confirm-dialog__cancel" variant="Muted" @click="emit('cancel')">
        Отмена
      </UiButton>
      <UiButton class="ui-confirm-dialog__confirm" variant="Danger" @click="emit('confirm')">
        Удалить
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
.ui-confirm-dialog__body {
  margin: 0;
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
