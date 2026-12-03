import type { Recipe } from './recipe.ts'

export const sampleRecipes: readonly Recipe[] = [
  { id: 'pasta', title: 'Паста с томатами и базиликом', minutes: 35, servings: 4 },
  { id: 'soup', title: 'Куриный суп с лапшой', minutes: 50, servings: 6 },
  { id: 'omelette', title: 'Омлет с овощами', minutes: 15, servings: 2 },
  { id: 'salad', title: 'Греческий салат', minutes: 20, servings: 4 },
]
