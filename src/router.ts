import { createRouter, createWebHistory } from 'vue-router'
import MealPlanAddPage from './components/MealPlanAddPage.vue'
import MealPlanPage from './components/MealPlanPage.vue'
import ProductCreatePage from './components/ProductCreatePage.vue'
import RecipeDetail from './components/RecipeDetail.vue'
import RecipeForm from './components/RecipeForm.vue'
import RecipeList from './components/RecipeList.vue'
import RecipePlanPage from './components/RecipePlanPage.vue'
import ShoppingListPage from './components/ShoppingListPage.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      component: RecipeList,
    },
    {
      path: '/plan',
      component: MealPlanPage,
    },
    {
      path: '/plan/add',
      component: MealPlanAddPage,
    },
    {
      path: '/plan/products/new',
      component: ProductCreatePage,
    },
    {
      path: '/shopping',
      component: ShoppingListPage,
    },
    {
      path: '/recipes/new',
      component: RecipeForm,
    },
    {
      path: '/recipes/:id/edit',
      component: RecipeForm,
      props: (route) => ({
        id: String(route.params.id),
      }),
    },
    {
      path: '/recipes/:id/plan',
      component: RecipePlanPage,
      props: (route) => ({
        id: String(route.params.id),
      }),
    },
    {
      path: '/recipes/:id',
      component: RecipeDetail,
      props: (route) => ({
        id: String(route.params.id),
      }),
    },
  ],
})
