import { createApp } from 'vue'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import Aura from '@primeuix/themes/aura'
import { definePreset } from '@primeuix/themes'
import App from './App.vue'
import router from './router'
import 'primeicons/primeicons.css'
import './index.css'

const NexaPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#f3f6f8',
      100: '#e4ebf0',
      200: '#cbd8e1',
      300: '#9fb8ca',
      400: '#6c94ae',
      500: '#2d5578',
      600: '#1c3d5a',
      700: '#17334c',
      800: '#0f2740',
      900: '#0a1c2e',
      950: '#06121f',
    },
  },
})

createApp(App)
  .use(createPinia())
  .use(router)
  .use(PrimeVue, {
    theme: {
      preset: NexaPreset,
      options: {
        darkModeSelector: '.nexa-dark',
        cssLayer: false,
      },
    },
  })
  .mount('#root')
