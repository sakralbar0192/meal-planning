import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  BY_TASTE_AMOUNT,
  DEFAULT_SERVINGS,
  buildIngredient,
  buildStep,
  formatAmount,
  ingredientNameError,
  ingredientsError,
  minutesError,
  parseAmount,
  filterSuggestions,
  parseMinutes,
  qtySuggestions,
  sanitizeMinutes,
  removeIngredient,
  removeStep,
  stepServings,
  stepTextError,
  stepsError,
  titleError,
  upsertIngredient,
  upsertStep,
} from './recipe-form.ts'

describe('titleError', () => {
  it('asks for a title only when it is empty', () => {
    assert.equal(titleError(''), 'Введите название')
    assert.equal(titleError('   '), 'Введите название')
    assert.equal(titleError('Паста'), undefined)
  })
})

describe('stepServings', () => {
  it('steps from four and does not go below one', () => {
    assert.equal(stepServings(DEFAULT_SERVINGS, 1), 5)
    assert.equal(stepServings(DEFAULT_SERVINGS, -1), 3)
    assert.equal(stepServings(1, -1), 1)
  })
})

describe('minutesError', () => {
  it('requires whole minutes and rejects empty or junk', () => {
    assert.equal(minutesError(''), 'Укажите время')
    assert.equal(minutesError('  '), 'Укажите время')
    assert.equal(minutesError('35'), undefined)
    assert.equal(minutesError(' 12 '), undefined)
    assert.equal(minutesError('abc'), 'Введите целое число минут')
    assert.equal(minutesError('-5'), 'Введите целое число минут')
    assert.equal(minutesError('1.5'), 'Введите целое число минут')
    assert.equal(minutesError('35м'), 'Введите целое число минут')
  })
})

describe('parseMinutes', () => {
  it('reads empty as zero and keeps whole minutes', () => {
    assert.equal(parseMinutes(''), 0)
    assert.equal(parseMinutes('  '), 0)
    assert.equal(parseMinutes('35'), 35)
    assert.equal(parseMinutes(' 12 '), 12)
  })
})

describe('sanitizeMinutes', () => {
  it('keeps only digits', () => {
    assert.equal(sanitizeMinutes('35'), '35')
    assert.equal(sanitizeMinutes('3a5м'), '35')
    assert.equal(sanitizeMinutes('abc'), '')
    assert.equal(sanitizeMinutes('1.5'), '15')
    assert.equal(sanitizeMinutes(''), '')
  })
})

describe('ingredientNameError', () => {
  it('asks for a name only when it is empty', () => {
    assert.equal(ingredientNameError(''), 'Введите ингредиент')
    assert.equal(ingredientNameError('   '), 'Введите ингредиент')
    assert.equal(ingredientNameError('Помидоры'), undefined)
  })
})

describe('parseAmount', () => {
  it('splits leading quantity from the unit', () => {
    assert.deepEqual(parseAmount('400 г'), { qty: '400', unit: 'г' })
    assert.deepEqual(parseAmount('4 шт'), { qty: '4', unit: 'шт' })
    assert.deepEqual(parseAmount('2 зубчика'), { qty: '2', unit: 'зубчика' })
    assert.deepEqual(parseAmount('1,5 л'), { qty: '1,5', unit: 'л' })
  })

  it('keeps range quantities with the unit', () => {
    assert.deepEqual(parseAmount('2-3 шт'), { qty: '2-3', unit: 'шт' })
    assert.deepEqual(parseAmount('1,5-2 л'), { qty: '1,5-2', unit: 'л' })
  })

  it('keeps unit-only amounts without a quantity', () => {
    assert.deepEqual(parseAmount('пучок'), { qty: '', unit: 'пучок' })
    assert.deepEqual(parseAmount(''), { qty: '', unit: '' })
  })

  it('keeps unsafe splits in the unit field', () => {
    assert.deepEqual(parseAmount('2-3шт'), { qty: '', unit: '2-3шт' })
  })
})

describe('formatAmount', () => {
  it('joins qty and unit and keeps single parts', () => {
    assert.equal(formatAmount('400', 'г'), '400 г')
    assert.equal(formatAmount(' 4 ', ' шт '), '4 шт')
    assert.equal(formatAmount('', 'пучок'), 'пучок')
    assert.equal(formatAmount('3', ''), '3')
    assert.equal(formatAmount('  ', '  '), '')
  })
})

describe('filterSuggestions', () => {
  it('keeps exact matches and other containing options', () => {
    assert.deepEqual(filterSuggestions('г', ['г', 'кг', 'мл']), ['г', 'кг'])
    assert.deepEqual(filterSuggestions('шт', ['г', 'шт', 'пучок']), ['шт'])
    assert.deepEqual(filterSuggestions('', ['г', 'кг']), [])
  })
})

describe('qtySuggestions', () => {
  it('always offers by-taste for empty, partial, or exact qty', () => {
    assert.deepEqual(qtySuggestions(''), [BY_TASTE_AMOUNT])
    assert.deepEqual(qtySuggestions('  '), [BY_TASTE_AMOUNT])
    assert.deepEqual(qtySuggestions('по'), [BY_TASTE_AMOUNT])
    assert.deepEqual(qtySuggestions('вкусу'), [BY_TASTE_AMOUNT])
    assert.deepEqual(qtySuggestions(BY_TASTE_AMOUNT), [BY_TASTE_AMOUNT])
    assert.deepEqual(qtySuggestions('4'), [])
  })
})

describe('buildIngredient', () => {
  it('trims the name and formats the amount', () => {
    assert.deepEqual(buildIngredient('  Паста  ', '400', 'г', 'i1'), {
      id: 'i1',
      name: 'Паста',
      amount: '400 г',
      kcal: null,
      protein: null,
      fat: null,
      carbs: null,
      nutritionSource: null,
      amountGrams: null,
    })
  })

  it('keeps nutrition fields and clears grams for by-taste amounts', () => {
    assert.deepEqual(
      buildIngredient('Помидоры', '4', 'шт', 'i2', false, {
        kcal: 18,
        protein: 0.9,
        fat: 0.2,
        carbs: 3.9,
        nutritionSource: 'reference_ru',
        amountGrams: 720,
      }),
      {
        id: 'i2',
        name: 'Помидоры',
        amount: '4 шт',
        kcal: 18,
        protein: 0.9,
        fat: 0.2,
        carbs: 3.9,
        nutritionSource: 'reference_ru',
        amountGrams: 720,
      },
    )
    assert.equal(
      buildIngredient('Соль', '', '', 'i3', true, { amountGrams: 5, nutritionSource: 'manual' })
        .amountGrams,
      null,
    )
  })
})

describe('upsertIngredient', () => {
  it('appends a new ingredient and replaces an existing one', () => {
    const first = { id: 'i1', name: 'Паста', amount: '400 г' }
    const second = { id: 'i2', name: 'Базилик', amount: 'пучок' }
    assert.deepEqual(upsertIngredient([], first), [first])
    assert.deepEqual(upsertIngredient([first], second), [first, second])
    assert.deepEqual(upsertIngredient([first, second], { ...first, amount: '500 г' }), [
      { id: 'i1', name: 'Паста', amount: '500 г' },
      second,
    ])
  })
})

describe('removeIngredient', () => {
  it('drops the ingredient with the given id', () => {
    const first = { id: 'i1', name: 'Паста', amount: '400 г' }
    const second = { id: 'i2', name: 'Базилик', amount: 'пучок' }
    assert.deepEqual(removeIngredient([first, second], 'i1'), [second])
    assert.deepEqual(removeIngredient([first], 'missing'), [first])
  })
})

describe('stepTextError', () => {
  it('asks for text only when it is empty', () => {
    assert.equal(stepTextError(''), 'Введите шаг')
    assert.equal(stepTextError('   '), 'Введите шаг')
    assert.equal(stepTextError('Сварить'), undefined)
  })
})

describe('ingredientsError', () => {
  it('asks for at least one ingredient', () => {
    assert.equal(ingredientsError([]), 'Добавьте ингредиент')
    assert.equal(ingredientsError([{ id: 'i1', name: 'Паста', amount: '400 г' }]), undefined)
  })
})

describe('stepsError', () => {
  it('asks for at least one step', () => {
    assert.equal(stepsError([]), 'Добавьте шаг')
    assert.equal(stepsError([{ id: 's1', text: 'Сварить' }]), undefined)
  })
})

describe('buildStep', () => {
  it('trims the step text', () => {
    assert.deepEqual(buildStep('  Вскипятить воду  ', 's1'), {
      id: 's1',
      text: 'Вскипятить воду',
    })
  })
})

describe('upsertStep', () => {
  it('appends a new step and replaces an existing one', () => {
    const first = { id: 's1', text: 'Сварить' }
    const second = { id: 's2', text: 'Обжарить' }
    assert.deepEqual(upsertStep([], first), [first])
    assert.deepEqual(upsertStep([first], second), [first, second])
    assert.deepEqual(upsertStep([first, second], { ...first, text: 'Посолить' }), [
      { id: 's1', text: 'Посолить' },
      second,
    ])
  })
})

describe('removeStep', () => {
  it('drops the step with the given id', () => {
    const first = { id: 's1', text: 'Сварить' }
    const second = { id: 's2', text: 'Обжарить' }
    assert.deepEqual(removeStep([first, second], 's1'), [second])
    assert.deepEqual(removeStep([first], 'missing'), [first])
  })
})
