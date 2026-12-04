import { createRouter, createWebHistory } from 'vue-router'
import RecipeDetail from './components/RecipeDetail.vue'
import RecipeList from './components/RecipeList.vue'
import { recipeCollection } from './recipes/recipe-collection.ts'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      component: RecipeList,
      props: { recipes: recipeCollection },
    },
    {
      path: '/recipes/:id',
      component: RecipeDetail,
      props: (route) => ({
        id: String(route.params.id),
        recipes: recipeCollection,
      }),
    },
  ],
})
