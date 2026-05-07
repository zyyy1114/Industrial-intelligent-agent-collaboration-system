import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import MainView from './views/MainView.vue'
import MonitorView from './views/MonitorView.vue'
import SemanticView from './views/SemanticView.vue'
import LoginView from './views/LoginView.vue'
import TaskView from './views/TaskView.vue'
import UserView from './views/UserView.vue'
import { isAuthenticated } from './api/auth'
import './style.css'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', component: LoginView, meta: { guest: true } },
    { path: '/', component: MainView, meta: { auth: true } },
    { path: '/monitor', component: MonitorView, meta: { auth: true } },
    { path: '/semantic', component: SemanticView, meta: { auth: true } },
    { path: '/tasks', component: TaskView, meta: { auth: true } },
    { path: '/users', component: UserView, meta: { auth: true, admin: true } },
  ],
})

router.beforeEach((to, from, next) => {
  const authenticated = isAuthenticated()
  if (to.meta.auth && !authenticated) {
    next('/login')
  } else if (to.meta.guest && authenticated) {
    next('/')
  } else {
    next()
  }
})

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')
