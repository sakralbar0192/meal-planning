import type { Recipe } from './recipe'

export const sampleRecipes: readonly Recipe[] = [
  {
    id: 'pasta',
    title: 'Паста с томатами и базиликом',
    minutes: 35,
    servings: 4,
    description: 'Простой семейный ужин на будний вечер. Соус готовится пока варится паста.',
    ingredients: [
      { id: 'pasta-ing-1', name: 'Паста', amount: '400 г', category: 'Бакалея' },
      { id: 'pasta-ing-2', name: 'Помидоры', amount: '4 шт', category: 'Овощи' },
      { id: 'pasta-ing-3', name: 'Базилик', amount: 'пучок', category: 'Овощи' },
      { id: 'pasta-ing-4', name: 'Чеснок', amount: '2 зубчика', category: 'Овощи' },
    ],
    steps: [
      {
        id: 'pasta-step-1',
        text: 'Вскипятить воду, посолить и отварить пасту al dente.',
      },
      {
        id: 'pasta-step-2',
        text: 'Обжарить чеснок, добавить помидоры и тушить 10 минут.',
      },
      {
        id: 'pasta-step-3',
        text: 'Смешать пасту с соусом, добавить базилик и подавать.',
      },
    ],
  },
  {
    id: 'soup',
    title: 'Куриный суп с лапшой',
    minutes: 50,
    servings: 6,
    description: 'Лёгкий бульон с лапшой и овощами на всю семью.',
    ingredients: [
      { id: 'soup-ing-1', name: 'Курица', amount: '600 г', category: 'Мясо' },
      { id: 'soup-ing-2', name: 'Лапша', amount: '200 г', category: 'Бакалея' },
      { id: 'soup-ing-3', name: 'Морковь', amount: '2 шт', category: 'Овощи' },
      { id: 'soup-ing-4', name: 'Лук', amount: '1 шт', category: 'Овощи' },
    ],
    steps: [
      {
        id: 'soup-step-1',
        text: 'Сварить куриный бульон, снять пену.',
      },
      {
        id: 'soup-step-2',
        text: 'Добавить нарезанные овощи и лапшу, варить до готовности.',
      },
    ],
  },
  {
    id: 'omelette',
    title: 'Омлет с овощами',
    minutes: 15,
    servings: 2,
    description: 'Быстрый завтрак на сковороде.',
    ingredients: [
      { id: 'omelette-ing-1', name: 'Яйца', amount: '4 шт', category: 'Молочное' },
      { id: 'omelette-ing-2', name: 'Молоко', amount: '50 мл', category: 'Молочное' },
      { id: 'omelette-ing-3', name: 'Помидоры', amount: '1 шт', category: 'Овощи' },
      { id: 'omelette-ing-4', name: 'Перец болгарский', amount: '0.5 шт', category: 'Овощи' },
    ],
    steps: [
      {
        id: 'omelette-step-1',
        text: 'Взбить яйца с молоком, добавить нарезанные овощи.',
      },
      {
        id: 'omelette-step-2',
        text: 'Вылить на сковороду и жарить под крышкой до готовности.',
      },
    ],
  },
  {
    id: 'salad',
    title: 'Греческий салат',
    minutes: 20,
    servings: 4,
    description: 'Свежий салат с сыром и оливками.',
    ingredients: [
      { id: 'salad-ing-1', name: 'Огурцы', amount: '2 шт', category: 'Овощи' },
      { id: 'salad-ing-2', name: 'Помидоры', amount: '3 шт', category: 'Овощи' },
      { id: 'salad-ing-3', name: 'Сыр фета', amount: '150 г', category: 'Молочное' },
      { id: 'salad-ing-4', name: 'Оливки', amount: '80 г', category: 'Бакалея' },
    ],
    steps: [
      {
        id: 'salad-step-1',
        text: 'Нарезать овощи и сыр, смешать с оливками.',
      },
      {
        id: 'salad-step-2',
        text: 'Заправить маслом и подавать.',
      },
    ],
  },
]
