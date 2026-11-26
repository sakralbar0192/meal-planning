# Фронтенд

Vue 3 SPA на Vite, не Nuxt.

- TypeScript с `"strict": true`.
- Только Composition API и `<script setup>`. Options API не использовать.
- Стили — `<style scoped>` в SFC.
- Tailwind, UI-кит, Vue Router и Pinia не ставить заранее. Роутер — когда появится второй экран. Pinia — когда состояние нужно нескольким экранам. Tailwind или UI-кит — когда конкретный экран без них не собирается.

Компонент делает одну вещь. Логику, которую можно проверить без DOM, выносить из SFC.
