import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'

import './assets/css/xp-base.css'
import './assets/css/xp-window.css'
import './assets/css/xp-sidebar.css'
import './assets/css/xp-content.css'
import './assets/css/xp-taskbar.css'

const app = createApp(App)
app.use(createPinia())
app.mount('#app')
