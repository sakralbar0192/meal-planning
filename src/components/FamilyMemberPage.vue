<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppFrame from '../layout/AppFrame.vue'
import {
  createFamilyMember,
  FamilyApiError,
  getFamilyMember,
  updateFamilyMember,
} from '../family/family-api.ts'
import {
  ACTIVITY_OPTIONS,
  anthropometryHint,
  dailyNormValue,
  draftFromForm,
  emptyFamilyForm,
  familyAgeError,
  familyNameError,
  FAMILY_DISCLAIMER,
  formFromMember,
  LIGHT_SLOTS,
  MAIN_SLOTS,
  memberBadge,
  needsAnthropometryHint,
  parseDailyKcal,
  parseOptionalMeasure,
  patchFromForm,
  slotKcalLine,
  slotLabel,
  type FamilyMember,
  type FamilySex,
} from '../family/family.ts'
import UiField from './ui/UiField.vue'

const SAVE_ERROR_TEXT = 'Не удалось сохранить. Попробуйте ещё раз.'
const OVERRIDE_HINT = 'Ручная правка перекрывает расчёт до следующего пересчёта'
const SLOT_HINT = 'Считаются от суточной нормы · только просмотр'
const SLOT_HINT_PENDING = 'Пересчитаются после сохранения · только просмотр'

const props = defineProps<{
  id?: string
}>()

const route = useRoute()
const router = useRouter()

const memberId = computed(() => props.id ?? '')
const isCreate = computed(() => route.path === '/family/new')

const form = reactive(emptyFamilyForm())
const member = ref<FamilyMember | null>(null)
const loading = ref(!isCreate.value)
const loadError = ref('')
const submitted = ref(false)
const saving = ref(false)
const saveError = ref('')
const editingNorm = ref(false)
const normInput = ref('')
const pendingDailyKcal = ref<number | null>(null)
const normDirty = ref(false)

const nameErr = computed(() => (submitted.value ? familyNameError(form.name) : ''))
const ageErr = computed(() => (submitted.value ? familyAgeError(form.ageYears) : ''))
const heightInvalid = computed(
  () => submitted.value && parseOptionalMeasure(form.heightCm) === undefined,
)
const weightInvalid = computed(
  () => submitted.value && parseOptionalMeasure(form.weightKg) === undefined,
)

const title = computed(() => {
  const name = form.name.trim()
  if (name !== '') return name
  return member.value?.name ?? ''
})

const shownDailyKcal = computed(() =>
  normDirty.value ? pendingDailyKcal.value : (member.value?.dailyKcal ?? null),
)
const shownIsChild = computed(() => {
  const age = Number(form.ageYears)
  if (Number.isFinite(age) && form.ageYears.trim() !== '') return age < 18
  return member.value?.isChild ?? false
})
const hintMember = computed(() => ({
  isChild: shownIsChild.value,
  heightCm: parseOptionalMeasure(form.heightCm) ?? null,
  weightKg: parseOptionalMeasure(form.weightKg) ?? null,
}))
const showHint = computed(
  () => member.value !== null && !editingNorm.value && needsAnthropometryHint(hintMember.value),
)
const slotHint = computed(() =>
  editingNorm.value || normDirty.value ? SLOT_HINT_PENDING : SLOT_HINT,
)

function close() {
  void router.push('/family')
}

function applyMember(next: FamilyMember) {
  member.value = next
  Object.assign(form, formFromMember(next))
  pendingDailyKcal.value = next.dailyKcal
  normDirty.value = false
  editingNorm.value = false
  normInput.value = String(next.dailyKcal)
}

async function load() {
  if (isCreate.value) {
    member.value = null
    Object.assign(form, emptyFamilyForm())
    pendingDailyKcal.value = null
    normDirty.value = false
    editingNorm.value = false
    submitted.value = false
    saveError.value = ''
    loadError.value = ''
    loading.value = false
    return
  }
  loading.value = true
  loadError.value = ''
  try {
    applyMember(await getFamilyMember(memberId.value))
  } catch (error) {
    loadError.value =
      error instanceof FamilyApiError && error.message.trim() !== ''
        ? error.message
        : 'Не удалось загрузить члена семьи'
  } finally {
    loading.value = false
  }
}

function setSex(sex: FamilySex) {
  form.sex = sex
}

function startNormEdit() {
  if (!member.value) return
  editingNorm.value = true
  normInput.value = String(shownDailyKcal.value ?? member.value.dailyKcal)
}

function finishNormEdit() {
  const parsed = parseDailyKcal(normInput.value)
  if (parsed === null || !member.value) return
  pendingDailyKcal.value = parsed
  normDirty.value = parsed !== member.value.dailyKcal
  editingNorm.value = false
}

async function save() {
  if (saving.value || loading.value) return
  submitted.value = true
  saveError.value = ''
  if (editingNorm.value) {
    finishNormEdit()
    if (editingNorm.value) return
  }
  const draft = draftFromForm(form)
  if (!draft) return
  saving.value = true
  try {
    if (isCreate.value) {
      await createFamilyMember(draft)
    } else {
      const patch = patchFromForm(
        form,
        normDirty.value ? (pendingDailyKcal.value ?? undefined) : undefined,
      )
      if (!patch) return
      await updateFamilyMember(memberId.value, patch)
    }
    await router.push('/family')
  } catch (error) {
    saveError.value =
      error instanceof FamilyApiError && error.message.trim() !== ''
        ? error.message
        : SAVE_ERROR_TEXT
  } finally {
    saving.value = false
  }
}

watch(
  memberId,
  () => {
    void load()
  },
  { immediate: true },
)
</script>

<template>
  <AppFrame title="" nav-active="family" :show-tab-bar="false">
    <template #header="{ layout }">
      <div class="family-member__bar" :class="`family-member__bar--${layout}`">
        <button class="family-member__back" type="button" @click="close">‹ Семья</button>
        <h1 class="family-member__title">{{ title }}</h1>
        <button
          class="family-member__save"
          type="button"
          :disabled="saving || loading"
          @click="save"
        >
          Сохранить
        </button>
      </div>
    </template>
    <template #default="{ layout }">
      <p v-if="loading" class="family-member__status">Загрузка…</p>
      <p v-else-if="loadError" class="family-member__error">{{ loadError }}</p>
      <form v-else class="family-member" :class="`family-member--${layout}`" @submit.prevent="save">
        <UiField v-model="form.name" label="Имя / подпись" :error="nameErr" :disabled="saving" />
        <div class="family-member__choice">
          <p class="family-member__label">Пол</p>
          <div class="family-member__sex">
            <button
              class="family-member__chip"
              :class="{ 'family-member__chip--active': form.sex === 'm' }"
              type="button"
              :disabled="saving"
              @click="setSex('m')"
            >
              М
            </button>
            <button
              class="family-member__chip"
              :class="{ 'family-member__chip--active': form.sex === 'f' }"
              type="button"
              :disabled="saving"
              @click="setSex('f')"
            >
              Ж
            </button>
          </div>
        </div>
        <UiField
          v-model="form.ageYears"
          label="Возраст"
          inputmode="decimal"
          :error="ageErr"
          :disabled="saving"
        />
        <div class="family-member__choice">
          <p class="family-member__label">Активность</p>
          <button
            v-for="option in ACTIVITY_OPTIONS"
            :key="option.value"
            class="family-member__activity"
            :class="{ 'family-member__activity--active': form.activity === option.value }"
            type="button"
            :disabled="saving"
            @click="form.activity = option.value"
          >
            {{ option.label }}
          </button>
        </div>
        <div class="family-member__anthro">
          <UiField
            v-model="form.heightCm"
            label="Рост, см"
            placeholder="необязательно"
            inputmode="decimal"
            :error="heightInvalid ? 'Рост должен быть положительным числом' : ''"
            :disabled="saving"
          />
          <UiField
            v-model="form.weightKg"
            label="Вес, кг"
            placeholder="необязательно"
            inputmode="decimal"
            :error="weightInvalid ? 'Вес должен быть положительным числом' : ''"
            :disabled="saving"
          />
        </div>

        <section v-if="member" class="family-member__card">
          <div class="family-member__card-head">
            <span class="family-member__label">Суточная норма</span>
            <span class="family-member__badge">{{ memberBadge(shownIsChild) }}</span>
          </div>
          <div v-if="editingNorm" class="family-member__norm-edit">
            <UiField
              v-model="normInput"
              label="ккал / сутки"
              inputmode="numeric"
              :disabled="saving"
            />
            <button class="family-member__save" type="button" @click="finishNormEdit">
              Готово
            </button>
          </div>
          <div v-else class="family-member__norm-row">
            <span class="family-member__norm">{{
              shownDailyKcal === null ? '' : dailyNormValue(shownDailyKcal)
            }}</span>
            <button class="family-member__save" type="button" @click="startNormEdit">
              Исправить
            </button>
          </div>
          <p v-if="editingNorm" class="family-member__hint">{{ OVERRIDE_HINT }}</p>
          <p v-else-if="showHint" class="family-member__hint">
            {{ anthropometryHint(shownIsChild) }}
          </p>
        </section>

        <section v-if="member" class="family-member__card family-member__slots">
          <h2 class="family-member__slots-title">Цели на слоты</h2>
          <p class="family-member__hint">{{ slotHint }}</p>
          <p class="family-member__group">Основные</p>
          <div v-for="slot in MAIN_SLOTS" :key="slot" class="family-member__slot">
            <span>{{ slotLabel(slot) }}</span>
            <span class="family-member__slot-kcal">{{
              slotKcalLine(member.slotTargets[slot])
            }}</span>
          </div>
          <p class="family-member__group">Лёгкие · до 150 ккал</p>
          <div v-for="slot in LIGHT_SLOTS" :key="slot" class="family-member__slot">
            <span>{{ slotLabel(slot) }}</span>
            <span class="family-member__slot-kcal">{{
              slotKcalLine(member.slotTargets[slot])
            }}</span>
          </div>
        </section>

        <p class="family-member__disclaimer">{{ FAMILY_DISCLAIMER }}</p>
        <p v-if="saveError" class="family-member__error">{{ saveError }}</p>
      </form>
    </template>
  </AppFrame>
</template>

<style scoped>
.family-member__bar {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: var(--space-12);
}

.family-member__bar--phone {
  padding: var(--space-16) var(--space-20);
}

.family-member__bar--tablet {
  padding: var(--space-16) var(--space-32);
}

.family-member__back,
.family-member__save {
  border: none;
  background: transparent;
  padding: 0;
  cursor: pointer;
}

.family-member__back {
  justify-self: start;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
}

.family-member__save {
  justify-self: end;
  font-size: var(--text-button-size);
  font-weight: var(--text-button-weight);
  line-height: var(--text-button-line);
  color: var(--editor-text-accent);
}

.family-member__save:disabled {
  color: var(--editor-text-disabled);
  cursor: default;
}

.family-member__title {
  margin: 0;
  font-size: var(--text-title-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-title-line);
  color: var(--editor-text-primary);
}

.family-member {
  display: flex;
  flex-direction: column;
  gap: var(--space-16);
}

.family-member__choice {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
}

.family-member__label,
.family-member__badge,
.family-member__hint,
.family-member__group,
.family-member__slot-kcal,
.family-member__status,
.family-member__disclaimer {
  margin: 0;
  font-size: var(--text-meta-size);
  font-weight: var(--text-meta-weight);
  line-height: var(--text-meta-line);
  color: var(--editor-text-secondary);
}

.family-member__sex,
.family-member__anthro,
.family-member__norm-edit,
.family-member__norm-row,
.family-member__card-head,
.family-member__slot {
  display: flex;
  align-items: center;
  gap: var(--space-8);
}

.family-member__sex,
.family-member__anthro {
  align-items: stretch;
  gap: var(--space-12);
}

.family-member__chip,
.family-member__activity {
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
  color: var(--editor-text-secondary);
  cursor: pointer;
}

.family-member__chip {
  flex: 1;
  min-height: 44px;
  font-size: var(--text-button-size);
  font-weight: var(--text-button-weight);
}

.family-member__activity {
  width: 100%;
  padding: var(--space-12);
  text-align: left;
  font-size: var(--text-body-size);
  font-weight: var(--text-body-weight);
  line-height: var(--text-body-line);
}

.family-member__chip--active,
.family-member__activity--active {
  border-color: transparent;
  background: var(--editor-bg-accent-soft);
  color: var(--editor-text-accent);
}

.family-member__anthro > * {
  flex: 1;
}

.family-member__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  padding: var(--space-16);
  border: var(--stroke-1) solid var(--editor-border-subtle);
  border-radius: var(--radius-12);
  background: var(--editor-bg-surface);
}

.family-member__slots {
  gap: var(--space-12);
}

.family-member__card-head,
.family-member__norm-row,
.family-member__slot {
  justify-content: space-between;
}

.family-member__norm-edit {
  align-items: flex-end;
}

.family-member__norm-edit :deep(.ui-field) {
  flex: 1;
}

.family-member__norm {
  font-size: var(--text-title-size);
  font-weight: var(--text-title-weight);
  line-height: var(--text-title-line);
  color: var(--editor-text-primary);
}

.family-member__slots-title {
  margin: 0;
  font-size: var(--text-label-size);
  font-weight: var(--text-label-weight);
  line-height: var(--text-label-line);
  letter-spacing: var(--text-label-tracking);
  color: var(--editor-text-primary);
}

.family-member__slot {
  font-size: var(--text-body-size);
  color: var(--editor-text-primary);
}

.family-member__disclaimer {
  padding: var(--space-12);
  border-radius: var(--radius-12);
  background: var(--editor-bg-muted);
}

.family-member__error {
  margin: 0;
  font-size: var(--text-meta-size);
  color: var(--editor-text-danger);
}
</style>
