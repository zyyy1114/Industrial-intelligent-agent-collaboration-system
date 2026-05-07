<template>
  <div v-if="isLoginPage">
    <router-view />
  </div>
  <div v-else>
    <nav class="navbar" v-if="authStore.isLoggedIn">
      <div class="navbar-brand">
        <router-link to="/" class="navbar-logo">工业智能体协作系统</router-link>
      </div>
      <div class="navbar-links">
        <router-link to="/" class="navbar-link" :class="{ active: $route.path === '/' }">演示主页</router-link>
        <router-link to="/tasks" class="navbar-link" :class="{ active: $route.path === '/tasks' }">任务管理</router-link>
        <router-link to="/monitor" class="navbar-link" :class="{ active: $route.path === '/monitor' }">结果监控</router-link>
        <router-link to="/semantic" class="navbar-link" :class="{ active: $route.path === '/semantic' }">语义消息</router-link>
        <router-link v-if="authStore.isAdmin" to="/users" class="navbar-link" :class="{ active: $route.path === '/users' }">用户管理</router-link>
      </div>
      <div class="navbar-user">
        <span class="navbar-username">{{ authStore.username }}</span>
        <button @click="handleLogout" class="navbar-logout">登出</button>
      </div>
    </nav>
    <router-view />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from './stores/authStore'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const isLoginPage = computed(() => route.path === '/login')

async function handleLogout() {
  await authStore.logout()
  router.push('/login')
}
</script>
