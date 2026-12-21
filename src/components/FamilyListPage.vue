<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import AppFrame from '../layout/AppFrame.vue'
import { FamilyApiError, listFamilyMembers } from '../family/family-api.ts'
import {
  dailyNormLine,
  FAMILY_DISCLAIMER,
  memberBadge,
  type FamilyMember,
} from '../family/family.ts'

const router = useRouter()
const members = ref<FamilyMember[]>([])
const loading = ref(true)
const loadError = ref('')

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    members.value = await listFamilyMembers()
  } catch (error) {
    loadError.value =
      error instanceof FamilyApiError && error.message.trim() !== ''
        ? error.message
        : 'Не удалось загрузить семью'
  } finally {
    loading.value = false
  }
}

function openCreate() {
  void router.push('/family/new')
}

function openMember(id: string) {
  void router.push(`/family/${id}`)
}

onMounted(() => {
  void load()
})
</script>

<template>
  <AppFrame title="Семья" nav-active="family">
    <template #action>
      <button class="family-list__add" type="button" @click="openCreate">+ Добавить</button>
    </template>
    <template #default>
      <div class="family-list">
        <p v-if="loading" class="family-list__status">Загрузка…</p>
        <p v-else-if="loadError" class="family-list__error">{{ loadError }}</p>
        <button
          v-for="member in members"
          :key="member.id"
          class="family-list__card"
          type="button"
          @click="openMember(member.id)"
        >
          <span class="family-list__row">
            <span class="family-list__name">{{ member.name }}</span>
            <span class="family-list__badge">{{ memberBadge(member.isChild) }}</span>
          </span>
          <span class="family-list__norm">{{ dailyNormLine(member.dailyKcal) }}</span>
        </button>
        <p class="family-list__disclaimer">{{ FAMILY_DISCLAIMER }}</p>
      </div>
    </template>
  </AppFrame>
</template>

<style scoped>
.family-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
}

.family-list__add {
  border: none;
  background: transparent;
  padding: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-accent);
  cursor: pointer;
}

.family-list__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  width: 100%;
  padding: var(--space-16);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
  text-align: left;
  cursor: pointer;
}

.family-list__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-12);
}

.family-list__name {
  font-size: var(--text-label-size);
  font-weight: var(--text-label-weight);
  line-height: var(--text-label-line);
  letter-spacing: var(--text-label-tracking);
  color: var(--editor-text-primary);
}

.family-list__badge,
.family-list__norm,
.family-list__status,
.family-list__disclaimer {
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
}

.family-list__norm {
  font-size: var(--text-body-size);
  font-weight: var(--text-body-weight);
  line-height: var(--text-body-line);
}

.family-list__status,
.family-list__error,
.family-list__disclaimer {
  margin: 0;
}

.family-list__error {
  font-size: var(--text-meta-size);
  color: var(--editor-text-danger);
}

.family-list__disclaimer {
  padding: var(--space-12);
  border-radius: var(--radius-12);
  background: var(--editor-bg-muted);
}
</style>
