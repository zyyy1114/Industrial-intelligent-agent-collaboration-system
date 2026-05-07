import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as taskApi from '../api/task'

export const useTaskStore = defineStore('task', () => {
  const tasks = ref([])
  const currentTaskEvents = ref([])
  const currentTaskId = ref(null)
  const loading = ref(false)
  const error = ref('')
  const pagination = ref({ page: 1, page_size: 10, total: 0 })
  const streamController = ref(null)
  const isStreaming = ref(false)

  const runningTasks = computed(() => tasks.value.filter(t => t.status === 'running'))
  const completedTasks = computed(() => tasks.value.filter(t => t.status === 'succeeded' || t.status === 'failed'))

  async function fetchTasks(params = {}) {
    loading.value = true
    error.value = ''
    try {
      const data = await taskApi.getTaskList({
        page: pagination.value.page,
        page_size: pagination.value.page_size,
        ...params,
      })
      tasks.value = data.items || []
      if (data.total !== undefined) {
        pagination.value.total = data.total
      } else {
        pagination.value.total = tasks.value.length
      }
    } catch (e) {
      error.value = e.message || '获取任务列表失败'
    } finally {
      loading.value = false
    }
  }

  async function fetchTaskDetail(taskId) {
    loading.value = true
    error.value = ''
    try {
      const data = await taskApi.getTaskDetail(taskId)
      currentTaskId.value = taskId
      currentTaskEvents.value = data.items || []
    } catch (e) {
      error.value = e.message || '获取任务详情失败'
    } finally {
      loading.value = false
    }
  }

  async function createTask(params) {
    loading.value = true
    error.value = ''
    try {
      const data = await taskApi.createTask({ ...params, stream: false })
      currentTaskId.value = data.items?.[0]?.task_id || null
      currentTaskEvents.value = data.items || []
      return data
    } catch (e) {
      error.value = e.message || '创建任务失败'
      throw e
    } finally {
      loading.value = false
    }
  }

  function startTaskStream(params, onEvent) {
    stopStream()
    isStreaming.value = true
    currentTaskEvents.value = []

    streamController.value = taskApi.createTaskStream(
      params,
      (event) => {
        currentTaskEvents.value.push(event)
        if (event.task_id && !currentTaskId.value) {
          currentTaskId.value = event.task_id
        }
        if (onEvent) onEvent(event)
      },
      (e) => {
        error.value = e.message || '流式任务出错'
        isStreaming.value = false
      },
      () => {
        isStreaming.value = false
      }
    )
  }

  function stopStream() {
    if (streamController.value) {
      streamController.value.abort()
      streamController.value = null
    }
    isStreaming.value = false
  }

  async function cancelTask(taskId) {
    try {
      await taskApi.cancelTask(taskId)
      stopStream()
      await fetchTasks()
    } catch (e) {
      error.value = e.message || '取消任务失败'
    }
  }

  function clearCurrentTask() {
    currentTaskId.value = null
    currentTaskEvents.value = []
    stopStream()
  }

  function setPagination(page, pageSize) {
    pagination.value.page = page
    if (pageSize) pagination.value.page_size = pageSize
  }

  return {
    tasks,
    currentTaskEvents,
    currentTaskId,
    loading,
    error,
    pagination,
    isStreaming,
    runningTasks,
    completedTasks,
    fetchTasks,
    fetchTaskDetail,
    createTask,
    startTaskStream,
    stopStream,
    cancelTask,
    clearCurrentTask,
    setPagination,
  }
})
