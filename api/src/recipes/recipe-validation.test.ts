import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ApiError } from '../common/api-error'
import { parseRecipeDraft } from './recipe-validation'

function validDraft(overrides: Record<string, unknown> = {}) {
  return {
    title: 'Паста',
    description: 'Описание',
    minutes: 20,
    servings: 4,
    ingredients: [{ id: 'i1', name: 'Соль', amount: 'по вкусу' }],
    steps: [{ id: 's1', text: 'Сварить' }],
    ...overrides,
  }
}

describe('parseRecipeDraft', () => {
  it('accepts a valid draft and trims fields', () => {
    const draft = parseRecipeDraft(
      validDraft({
        title: '  Паста  ',
        description: '  Соус  ',
        ingredients: [{ id: 'i1', name: '  Соль  ', amount: '  по вкусу  ' }],
        steps: [{ id: 's1', text: '  Сварить  ' }],
      }),
    )
    assert.equal(draft.title, 'Паста')
    assert.equal(draft.description, 'Соус')
    assert.deepEqual(draft.ingredients, [
      { id: 'i1', name: 'Соль', amount: 'по вкусу', category: 'Прочее' },
    ])
    assert.deepEqual(draft.steps, [{ id: 's1', text: 'Сварить' }])
  })

  it('rejects duplicate ingredient ids with VALIDATION_ERROR', () => {
    assert.throws(
      () =>
        parseRecipeDraft(
          validDraft({
            ingredients: [
              { id: 'same', name: 'Соль', amount: '1 г' },
              { id: 'same', name: 'Перец', amount: '1 г' },
            ],
          }),
        ),
      (error: unknown) =>
        error instanceof ApiError &&
        error.code === 'VALIDATION_ERROR' &&
        error.message === 'Идентификаторы ингредиентов должны быть уникальны',
    )
  })

  it('rejects duplicate step ids with VALIDATION_ERROR', () => {
    assert.throws(
      () =>
        parseRecipeDraft(
          validDraft({
            steps: [
              { id: 'same', text: 'Первый' },
              { id: 'same', text: 'Второй' },
            ],
          }),
        ),
      (error: unknown) =>
        error instanceof ApiError &&
        error.code === 'VALIDATION_ERROR' &&
        error.message === 'Идентификаторы шагов должны быть уникальны',
    )
  })

  it('rejects an empty title', () => {
    assert.throws(
      () => parseRecipeDraft(validDraft({ title: '   ' })),
      (error: unknown) =>
        error instanceof ApiError &&
        error.code === 'VALIDATION_ERROR' &&
        error.message === 'Введите название',
    )
  })
})
