<template>
  <div class="page">
    <header class="topbar">
      <div>
        <h1>任务管理</h1>
        <p>创建、监控和管理物料检测任务</p>
      </div>
      <div class="control-row">
        <button class="primary" @click="showCreateDialog = true">创建任务</button>
        <button @click="loadTasks">刷新列表</button>
      </div>
    </header>

    <section class="card">
      <div class="scene-header">
        <h2>任务列表</h2>
        <div class="control-row">
          <select v-model="filterStatus" class="form-input form-input-sm" @change="loadTasks">
            <option value="">全部状态</option>
            <option value="running">运行中</option>
            <option value="succeeded">已完成</option>
            <option value="failed">失败</option>
          </select>
        </div>
      </div>
      <div class="table-wrap">
        <table class="monitor-table">
          <thead>
            <tr>
              <th>任务ID</th>
              <th>创建时间</th>
              <th>完成时间</th>
              <th>耗时</th>
              <th>状态</th>
              <th>错误</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="t in taskStore.tasks" :key="t.task_id">
              <td class="task-id-cell">{{ t.task_id }}</td>
              <td>{{ formatTimestamp(t.created_at) }}</td>
              <td>{{ t.finished_at ? formatTimestamp(t.finished_at) : '-' }}</td>
              <td>{{ t.elapsed_time ? (t.elapsed_time / 1000).toFixed(1) + 's' : '-' }}</td>
              <td>
                <span class="badge" :class="statusClass(t.status)">{{ statusLabel(t.status) }}</span>
              </td>
              <td>{{ t.error || '-' }}</td>
              <td>
                <div class="control-row">
                  <button @click="viewDetail(t.task_id)">详情</button>
                  <button v-if="t.status === 'running'" class="danger" @click="handleCancel(t.task_id)">取消</button>
                </div>
              </td>
            </tr>
            <tr v-if="!taskStore.tasks.length">
              <td colspan="7" style="text-align:center;color:var(--muted)">暂无任务</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="pagination" v-if="taskStore.pagination.total > taskStore.pagination.page_size">
        <button :disabled="taskStore.pagination.page <= 1" @click="changePage(taskStore.pagination.page - 1)">上一页</button>
        <span class="pagination-info">第 {{ taskStore.pagination.page }} 页</span>
        <button :disabled="taskStore.pagination.page * taskStore.pagination.page_size >= taskStore.pagination.total" @click="changePage(taskStore.pagination.page + 1)">下一页</button>
      </div>
    </section>

    <div v-if="showCreateDialog" class="dialog-overlay" @click.self="showCreateDialog = false">
      <div class="card dialog-card">
        <h2>创建语义通信检测任务</h2>
        <form @submit.prevent="handleCreateWithWatchMode" class="login-form">
          <input type="hidden" v-model="createForm.type" />
          <div class="form-group">
            <label class="form-label">输出方式</label>
            <select v-model="createForm.stream" class="form-input">
              <option :value="true">流式输出（实时）</option>
              <option :value="false">非流式输出（等待完成）</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">工件数量</label>
            <input type="number" v-model.number="createForm.workpieces" class="form-input" min="1" max="100" />
          </div>
          <div class="form-group">
            <label class="form-label">物料类型数量</label>
            <input type="number" v-model.number="createForm.materials" class="form-input" min="1" max="20" />
          </div>
          <div class="form-group">
            <label class="form-label">观看方式</label>
            <div class="radio-group">
              <label class="radio-option">
                <input type="radio" v-model="watchMode" value="stay" />
                <span class="radio-label">
                  <span class="option-title">停留在任务管理页面</span>
                  <span class="option-description">创建后继续管理任务</span>
                </span>
              </label>
              <label class="radio-option">
                <input type="radio" v-model="watchMode" value="goto" />
                <span class="radio-label">
                  <span class="option-title">跳转到演示主页观看</span>
                  <span class="option-description">创建后自动观看动画演示</span>
                </span>
              </label>
              <label class="radio-option">
                <input type="radio" v-model="watchMode" value="newWindow" />
                <span class="radio-label">
                  <span class="option-title">在新窗口观看</span>
                  <span class="option-description">创建后在新窗口观看动画</span>
                </span>
              </label>
            </div>
          </div>
          <div v-if="createError" class="form-error">{{ createError }}</div>
          <div class="control-row">
            <button type="submit" class="primary" :disabled="taskStore.loading">
              {{ taskStore.loading ? '创建中...' : '创建任务' }}
            </button>
            <button type="button" @click="showCreateDialog = false">取消</button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="showDetailDialog" class="dialog-overlay" @click.self="closeDetail">
      <div class="card dialog-card dialog-card-wide">
        <div class="scene-header">
          <h2>任务详情 - {{ detailTaskId }}</h2>
          <div class="control-row">
            <span class="badge" :class="{ running: taskStore.isStreaming }">
              {{ taskStore.isStreaming ? '流式接收中' : '已停止' }}
            </span>
            <button v-if="taskStore.isStreaming" class="danger" @click="taskStore.stopStream()">停止接收</button>
            <button @click="closeDetail">关闭</button>
          </div>
        </div>
        <div class="event-feed task-detail-feed">
          <div
            v-for="(evt, idx) in taskStore.currentTaskEvents"
            :key="idx"
            class="event-item"
            :class="{ 'event-fault': isFaultEvent(evt) }"
          >
            <div class="event-meta">
              <span class="badge" :class="eventTypeClass(evt.event_type)">{{ evt.event_type }}</span>
              <span v-if="evt.agent_name" style="margin-left:8px;color:var(--accent)">{{ evt.agent_name }}</span>
              <span style="margin-left:8px;color:var(--muted)">{{ formatTimestamp(evt.created_at) }}</span>
              <span v-if="evt.elapsed_time" style="margin-left:8px;color:var(--muted)">{{ (evt.elapsed_time / 1000).toFixed(1) }}s</span>
            </div>
            <div v-if="evt.data && evt.data.msg_type" class="event-data">
              <strong>{{ evt.data.msg_type }}</strong>
              <span style="color:var(--muted);margin:0 6px">{{ evt.data.sender }} → {{ evt.data.receiver }}</span>
              <span v-if="evt.data.semantic_payload" class="event-payload">
                {{ summarizePayload(evt.data.semantic_payload) }}
              </span>
            </div>
            <div v-if="evt.status && evt.event_type === 'agent_finished'" class="event-status">
              <span :style="{ color: evt.status === 'succeeded' ? 'var(--good)' : 'var(--bad)' }">{{ evt.status }}</span>
              <span v-if="evt.error" style="color:var(--bad);margin-left:8px">{{ evt.error }}</span>
            </div>
          </div>
          <div v-if="!taskStore.currentTaskEvents.length" style="color:var(--muted);text-align:center;padding:20px">
            暂无事件数据
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useTaskStore } from '../stores/taskStore'

const taskStore = useTaskStore()
const showCreateDialog = ref(false)
const showDetailDialog = ref(false)
const detailTaskId = ref(null)
const filterStatus = ref('')
const createError = ref('')
const watchMode = ref('goto') // 默认跳转到演示主页
const createForm = ref({
  type: 1,
  stream: true,
  workpieces: 20,
  materials: 6,
})

function formatTimestamp(ts) {
  if (!ts) return '-'
  return new Date(ts).toLocaleString()
}

function statusClass(status) {
  if (status === 'running') return 'running'
  if (status === 'succeeded') return ''
  if (status === 'failed') return ''
  return ''
}

function statusLabel(status) {
  const map = { running: '运行中', succeeded: '已完成', failed: '失败', pending: '等待中' }
  return map[status] || status
}

function eventTypeClass(eventType) {
  if (eventType === 'task_started' || eventType === 'task_finished') return 'running'
  if (eventType === 'agent_started') return ''
  if (eventType === 'agent_finished') return ''
  if (eventType === 'message') return ''
  return ''
}

function isFaultEvent(evt) {
  return evt.status === 'failed' || (evt.data && evt.data.msg_type && evt.data.msg_type.includes('fault'))
}

function summarizePayload(payload) {
  if (!payload) return ''
  const keys = Object.keys(payload).slice(0, 3)
  return keys.map(k => `${k}=${payload[k]}`).join(', ')
}

async function loadTasks() {
  await taskStore.fetchTasks({ status: filterStatus.value || undefined })
}

async function handleCreateWithWatchMode() {
  createError.value = ''
  try {
    // 确保使用流式输出以便观看动画
    const taskParams = {
      ...createForm.value,
      stream: true
    }
    
    // 创建任务
    const result = await taskStore.createTask(taskParams)
    
    if (result.success) {
      showCreateDialog.value = false
      
      // 根据选择的观看方式执行相应操作
      switch (watchMode.value) {
        case 'stay':
          // 停留在任务管理页面
          await loadTasks()
          if (taskStore.currentTaskId) {
            viewDetail(taskStore.currentTaskId)
          }
          break
          
        case 'goto':
          // 跳转到演示主页
          window.location.href = '/'
          break
          
        case 'newWindow':
          // 在新窗口打开演示主页
          const newWindow = window.open('/', '_blank', 'width=1400,height=900')
          if (newWindow) {
            // 可选：在新窗口加载后传递任务信息
            setTimeout(() => {
              console.log('新窗口已打开，任务ID:', result.task_id)
            }, 1000)
          }
          break
      }
    }
  } catch (e) {
    createError.value = e.message || '创建任务失败'
  }
}

async function viewDetail(taskId) {
  detailTaskId.value = taskId
  showDetailDialog.value = true
  await taskStore.fetchTaskDetail(taskId)
}

function closeDetail() {
  taskStore.stopStream()
  showDetailDialog.value = false
  detailTaskId.value = null
  taskStore.clearCurrentTask()
}

async function handleCancel(taskId) {
  await taskStore.cancelTask(taskId)
  await loadTasks()
}

function changePage(page) {
  taskStore.setPagination(page)
  loadTasks()
}

onMounted(loadTasks)

onUnmounted(() => {
  taskStore.stopStream()
})
</script>
