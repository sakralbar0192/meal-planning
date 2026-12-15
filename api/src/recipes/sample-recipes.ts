import type { Recipe } from './recipe'

const blank: Pick<Recipe, 'description' | 'ingredients' | 'steps'> = {
  description: '',
  ingredients: [],
  steps: [],
}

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
  { id: 'soup', title: 'Куриный суп с лапшой', minutes: 50, servings: 6, ...blank },
  { id: 'omelette', title: 'Омлет с овощами', minutes: 15, servings: 2, ...blank },
  { id: 'salad', title: 'Греческий салат', minutes: 20, servings: 4, ...blank },
]
