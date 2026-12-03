<script setup lang="ts">
import RecipeList from './components/RecipeList.vue'
import { sampleRecipes } from './recipes/sample-recipes.ts'
</script>

<template>
  <RecipeList :recipes="sampleRecipes" />
</template>
