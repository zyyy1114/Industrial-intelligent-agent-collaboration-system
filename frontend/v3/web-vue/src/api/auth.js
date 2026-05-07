const BASE_URL = ''

function getAuthHeaders() {
  const token = localStorage.getItem('access_token')
  const headers = { 'Content-Type': 'application/json' }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  return headers
}

export async function request(url, options = {}) {
  const resp = await fetch(BASE_URL + url, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  })
  const data = await resp.json()
  if (data.code === 401) {
    localStorage.removeItem('access_token')
    localStorage.removeItem('user_info')
    window.location.hash = '#/login'
    throw new Error('登录已过期，请重新登录')
  }
  if (data.code !== 200 && data.code !== undefined) {
    throw new Error(data.message || data.msg || '请求失败')
  }
  return data
}

export async function login(username, password) {
  const data = await request('/api/v1/user/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
  if (data.access_token) {
    localStorage.setItem('access_token', data.access_token)
    localStorage.setItem('user_info', JSON.stringify(data.data || {}))
  }
  return data
}

export async function logout() {
  try {
    await request('/api/v1/user/logout', { method: 'POST' })
  } finally {
    localStorage.removeItem('access_token')
    localStorage.removeItem('user_info')
  }
}

export async function register(userInfo) {
  return request('/api/v1/user/register', {
    method: 'POST',
    body: JSON.stringify(userInfo),
  })
}

export async function getUsers() {
  return request('/api/v1/user/users')
}

export async function updateUser(userId, userInfo) {
  return request(`/api/v1/user/${userId}`, {
    method: 'PUT',
    body: JSON.stringify(userInfo),
  })
}

export async function deleteUser(userId) {
  return request(`/api/v1/user/${userId}`, {
    method: 'DELETE',
  })
}

export async function changePassword(username, oldPassword, newPassword) {
  return request(`/api/v1/user/${username}/password`, {
    method: 'PUT',
    body: JSON.stringify({ old_password: oldPassword, new_password: newPassword }),
  })
}

export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('user_info') || 'null')
  } catch {
    return null
  }
}

export function getStoredToken() {
  return localStorage.getItem('access_token') || null
}

export function isAuthenticated() {
  return !!localStorage.getItem('access_token')
}
