<template>
  <div class="page">
    <header class="topbar">
      <div>
        <h1>用户管理</h1>
        <p>管理系统用户账号</p>
      </div>
      <div class="control-row">
        <button class="primary" @click="showAddDialog = true">新增用户</button>
        <button @click="loadUsers">刷新</button>
      </div>
    </header>

    <section class="card">
      <div class="table-wrap">
        <table class="monitor-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>用户名</th>
              <th>邮箱</th>
              <th>手机号</th>
              <th>角色</th>
              <th>最后登录</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="u in users" :key="u.id">
              <td>{{ u.id }}</td>
              <td>{{ u.username }}</td>
              <td>{{ u.email }}</td>
              <td>{{ u.phone || '-' }}</td>
              <td><span class="badge" :class="{ running: u.role === 'admin' }">{{ u.role }}</span></td>
              <td>{{ u.last_login || '-' }}</td>
              <td><span class="badge" :class="{ running: u.is_active }">{{ u.is_active ? '活跃' : '禁用' }}</span></td>
              <td>
                <div class="control-row">
                  <button @click="openEditDialog(u)">编辑</button>
                  <button class="danger" @click="handleDelete(u)">删除</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <div v-if="showAddDialog" class="dialog-overlay" @click.self="showAddDialog = false">
      <div class="card dialog-card">
        <h2>{{ editingUser ? '编辑用户' : '新增用户' }}</h2>
        <form @submit.prevent="handleSave" class="login-form">
          <div class="form-group">
            <label class="form-label">用户名</label>
            <input type="text" v-model="form.username" class="form-input" :disabled="!!editingUser" placeholder="4-20字符" required />
          </div>
          <div class="form-group" v-if="!editingUser">
            <label class="form-label">密码</label>
            <input type="password" v-model="form.password" class="form-input" placeholder="8-20字符" required />
          </div>
          <div class="form-group">
            <label class="form-label">邮箱</label>
            <input type="email" v-model="form.email" class="form-input" placeholder="电子邮箱" required />
          </div>
          <div class="form-group">
            <label class="form-label">手机号</label>
            <input type="text" v-model="form.phone" class="form-input" placeholder="手机号（可选）" />
          </div>
          <div class="form-group">
            <label class="form-label">角色</label>
            <select v-model="form.role" class="form-input">
              <option value="user">user</option>
              <option value="admin">admin</option>
            </select>
          </div>
          <div v-if="formError" class="form-error">{{ formError }}</div>
          <div class="control-row">
            <button type="submit" class="primary">{{ editingUser ? '保存' : '创建' }}</button>
            <button type="button" @click="closeDialog">取消</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import * as authApi from '../api/auth'

const users = ref([])
const showAddDialog = ref(false)
const editingUser = ref(null)
const formError = ref('')
const form = ref({
  username: '',
  password: '',
  email: '',
  phone: '',
  role: 'user',
})

async function loadUsers() {
  try {
    const data = await authApi.getUsers()
    users.value = data.items || data.data || []
  } catch (e) {
    console.error('加载用户列表失败:', e)
  }
}

function openEditDialog(user) {
  editingUser.value = user
  form.value = {
    username: user.username,
    password: '',
    email: user.email || '',
    phone: user.phone || '',
    role: user.role || 'user',
  }
  formError.value = ''
  showAddDialog.value = true
}

function closeDialog() {
  showAddDialog.value = false
  editingUser.value = null
  form.value = { username: '', password: '', email: '', phone: '', role: 'user' }
  formError.value = ''
}

async function handleSave() {
  formError.value = ''
  try {
    if (editingUser.value) {
      await authApi.updateUser(editingUser.value.id, {
        email: form.value.email,
        phone: form.value.phone,
        role: form.value.role,
      })
    } else {
      await authApi.register(form.value)
    }
    closeDialog()
    await loadUsers()
  } catch (e) {
    formError.value = e.message || '操作失败'
  }
}

async function handleDelete(user) {
  if (!confirm(`确定删除用户 ${user.username} 吗？`)) return
  try {
    await authApi.deleteUser(user.id)
    await loadUsers()
  } catch (e) {
    alert('删除失败: ' + (e.message || '未知错误'))
  }
}

onMounted(loadUsers)
</script>
