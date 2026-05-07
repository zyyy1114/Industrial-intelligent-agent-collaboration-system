<template>
  <div class="login-page">
    <div class="card login-card">
      <div class="login-header">
        <h1>工业智能体协作系统</h1>
        <p>{{ isRegister ? '创建新账户' : '请登录以继续' }}</p>
      </div>
      
      <!-- 登录表单 -->
      <form v-if="!isRegister" @submit.prevent="handleLogin" class="login-form">
        <div class="form-group">
          <label class="form-label">用户名</label>
          <input
            type="text"
            v-model="form.username"
            class="form-input"
            placeholder="请输入用户名"
            autocomplete="username"
            required
          />
        </div>
        <div class="form-group">
          <label class="form-label">密码</label>
          <input
            type="password"
            v-model="form.password"
            class="form-input"
            placeholder="请输入密码"
            autocomplete="current-password"
            required
          />
        </div>
        <div v-if="authStore.loginError" class="form-error">{{ authStore.loginError }}</div>
        <button type="submit" class="primary login-btn" :disabled="authStore.loading">
          {{ authStore.loading ? '登录中...' : '登 录' }}
        </button>
        <div v-if="isAdminLoggedIn" class="form-switch">
          没有账户？<a href="#" @click.prevent="toggleMode">立即注册</a>
        </div>
        <div v-else class="form-switch">
          请联系管理员创建账户
        </div>
        <button type="button" class="login-btn" @click="mockLogin" :disabled="authStore.loading">
          模拟登录（测试）
        </button>
      </form>
      
      <!-- 注册表单（仅管理员可见） -->
      <form v-if="isRegister && isAdminLoggedIn" @submit.prevent="handleRegister" class="login-form">
        <div class="form-group">
          <label class="form-label">用户名</label>
          <input
            type="text"
            v-model="registerForm.username"
            class="form-input"
            placeholder="请输入用户名"
            autocomplete="username"
            required
          />
        </div>
        <div class="form-group">
          <label class="form-label">邮箱</label>
          <input
            type="email"
            v-model="registerForm.email"
            class="form-input"
            placeholder="请输入邮箱"
            autocomplete="email"
            required
          />
        </div>
        <div class="form-group">
          <label class="form-label">密码</label>
          <input
            type="password"
            v-model="registerForm.password"
            class="form-input"
            placeholder="请输入密码"
            autocomplete="new-password"
            required
          />
        </div>
        <div class="form-group">
          <label class="form-label">确认密码</label>
          <input
            type="password"
            v-model="registerForm.confirmPassword"
            class="form-input"
            placeholder="请再次输入密码"
            autocomplete="new-password"
            required
          />
        </div>
        <div v-if="authStore.registerError" class="form-error">{{ authStore.registerError }}</div>
        <button type="submit" class="primary login-btn" :disabled="authStore.loading">
          {{ authStore.loading ? '注册中...' : '注 册' }}
        </button>
        <div class="form-switch">
          已有账户？<a href="#" @click.prevent="toggleMode">立即登录</a>
        </div>
      </form>
      
      <!-- 非管理员权限提示 -->
      <div v-if="isRegister && !isAdminLoggedIn" class="permission-error">
        <div class="form-error">
          <h3>权限不足</h3>
          <p>只有管理员才能创建新用户账户。</p>
          <p>请联系系统管理员为您创建账户。</p>
        </div>
        <div class="form-switch">
          <a href="#" @click.prevent="toggleMode">返回登录</a>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/authStore'

const router = useRouter()
const authStore = useAuthStore()

const isRegister = ref(false)

// 检查当前是否已登录且是管理员
const isAdminLoggedIn = computed(() => authStore.isLoggedIn && authStore.isAdmin)

const form = reactive({
  username: '',
  password: '',
})

const registerForm = reactive({
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
})

async function handleLogin() {
  authStore.clearError()
  try {
    await authStore.login(form.username, form.password)
    router.push('/')
  } catch (e) {
    // error is already set in store
  }
}

async function handleRegister() {
  authStore.clearError()
  
  // 验证密码是否匹配
  if (registerForm.password !== registerForm.confirmPassword) {
    authStore.registerError = '两次输入的密码不一致'
    return
  }
  
  // 验证密码强度
  if (registerForm.password.length < 6) {
    authStore.registerError = '密码长度至少6位'
    return
  }
  
  try {
    const userInfo = {
      username: registerForm.username,
      email: registerForm.email,
      password: registerForm.password,
    }
    await authStore.register(userInfo)
    
    // 注册成功后自动登录
    await authStore.login(registerForm.username, registerForm.password)
    router.push('/')
  } catch (e) {
    // error is already set in store
  }
}

function toggleMode() {
  isRegister.value = !isRegister.value
  authStore.clearError()
  // 清空表单
  form.username = ''
  form.password = ''
  registerForm.username = ''
  registerForm.email = ''
  registerForm.password = ''
  registerForm.confirmPassword = ''
}

function mockLogin() {
  localStorage.setItem('access_token', 'mock_token_123456')
  localStorage.setItem('user_info', JSON.stringify({
    id: 1,
    username: 'test_user',
    email: 'test@example.com',
    role: 'admin',
    is_active: true,
  }))
  authStore.token = 'mock_token_123456'
  authStore.user = { id: 1, username: 'test_user', email: 'test@example.com', role: 'admin', is_active: true }
  router.push('/')
}
</script>
