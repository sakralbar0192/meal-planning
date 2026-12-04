import { createRouter, createWebHistory } from 'vue-router'
import RecipeDetail from './components/RecipeDetail.vue'
import RecipeList from './components/RecipeList.vue'
import { sampleRecipes } from './recipes/sample-recipes.ts'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      component: RecipeList,
      props: { recipes: sampleRecipes },
    },
    {
      path: '/recipes/:id',
      component: RecipeDetail,
      props: (route) => ({
        id: String(route.params.id),
        recipes: sampleRecipes,
      }),
    },
  ],
})
