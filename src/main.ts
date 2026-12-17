// 重定向
const params = new URLSearchParams(window.location.search)
const redirectPath = params.get('p')
if (redirectPath && redirectPath.startsWith('/') && !redirectPath.startsWith('//')) {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  history.replaceState(null, '', `${base}${redirectPath}`)
}

import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './styles/index.less'

createApp(App).use(router).mount('#app')
