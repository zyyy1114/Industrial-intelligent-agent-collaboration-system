import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as authApi from '../api/auth'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(authApi.getStoredToken())
  const user = ref(authApi.getStoredUser())
  const loginError = ref('')
  const registerError = ref('')
  const loading = ref(false)

  const isLoggedIn = computed(() => !!token.value)
  const isAdmin = computed(() => user.value?.role === 'admin')
  const username = computed(() => user.value?.username || '')

  async function login(usernameVal, password) {
    loading.value = true
    loginError.value = ''
    try {
      const data = await authApi.login(usernameVal, password)
      token.value = data.access_token
      user.value = data.data || authApi.getStoredUser()
      return data
    } catch (e) {
      loginError.value = e.message || '登录失败'
      throw e
    } finally {
      loading.value = false
    }
  }

  async function register(userInfo) {
    loading.value = true
    registerError.value = ''
    try {
      const data = await authApi.register(userInfo)
      return data
    } catch (e) {
      registerError.value = e.message || '注册失败'
      throw e
    } finally {
      loading.value = false
    }
  }

  async function logout() {
    try {
      await authApi.logout()
    } finally {
      token.value = null
      user.value = null
    }
  }

  function clearError() {
    loginError.value = ''
    registerError.value = ''
  }

  return {
    token,
    user,
    loginError,
    registerError,
    loading,
    isLoggedIn,
    isAdmin,
    username,
    login,
    register,
    logout,
    clearError,
  }
})
