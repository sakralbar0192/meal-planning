import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  PROMPT_NAMES_PER_CATEGORY,
  capNamesForPrompt,
  parseModelDecisions,
  resolveCreateOutputName,
} from './ingredient-enrichment'

describe('resolveCreateOutputName', () => {
  it('accepts model name when normalized names match', () => {
    assert.equal(resolveCreateOutputName('молоко', 'Молоко'), 'Молоко')
  })

  it('falls back to input when model invents another name', () => {
    assert.equal(resolveCreateOutputName('Молоко', 'Хлеб'), 'Молоко')
  })

  it('falls back to input when model name is empty', () => {
    assert.equal(resolveCreateOutputName('соль', ''), 'Соль')
  })
})

describe('capNamesForPrompt', () => {
  it('keeps at most the prompt limit', () => {
    const names = Array.from({ length: PROMPT_NAMES_PER_CATEGORY + 5 }, (_, i) => `Name ${i}`)
    assert.equal(capNamesForPrompt(names).length, PROMPT_NAMES_PER_CATEGORY)
    assert.equal(capNamesForPrompt(names, 3).length, 3)
  })
})

describe('parseModelDecisions', () => {
  it('parses a bare JSON array', () => {
    const parsed = parseModelDecisions(
      JSON.stringify([
        { index: 0, category: 'Овощи', action: 'create', name: 'Помидоры' },
        { index: 1, category: 'Молочное', action: 'reuse', name: 'Молоко' },
      ]),
      2,
    )
    assert.deepEqual(parsed, [
      { category: 'Овощи', action: 'create', name: 'Помидоры' },
      { category: 'Молочное', action: 'reuse', name: 'Молоко' },
    ])
  })

  it('fills missing indexes and extracts JSON from surrounding text', () => {
    const parsed = parseModelDecisions(
      'Вот ответ:\n[{"index":1,"category":"Бакалея","action":"create","name":"Мука"}]\n',
      2,
    )
    assert.ok(parsed)
    assert.equal(parsed![0]!.category, 'Прочее')
    assert.equal(parsed![0]!.action, 'create')
    assert.equal(parsed![0]!.name, '')
    assert.deepEqual(parsed![1], { category: 'Бакалея', action: 'create', name: 'Мука' })
  })

  it('returns null when no usable decisions', () => {
    assert.equal(parseModelDecisions('не JSON', 1), null)
    assert.equal(parseModelDecisions('[]', 1), null)
  })
})
