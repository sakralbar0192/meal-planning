import { createApp } from 'vue'
import { router } from './router.ts'
import '@fontsource/manrope/400.css'
import '@fontsource/manrope/500.css'
import '@fontsource/manrope/600.css'
import '@fontsource/manrope/700.css'
import App from './App.vue'
import './styles/tokens.css'
import './styles/base.css'

createApp(App).use(router).mount('#app')
