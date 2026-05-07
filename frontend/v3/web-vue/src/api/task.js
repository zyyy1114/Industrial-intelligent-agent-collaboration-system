import { request } from './auth'

export async function createTask(params) {
  return request('/api/v1/task', {
    method: 'POST',
    body: JSON.stringify(params),
  })
}

export async function cancelTask(taskId) {
  return request('/api/v1/task/cancel', {
    method: 'POST',
    body: JSON.stringify({ task_id: taskId }),
  })
}

export async function getTaskList(params = {}) {
  return request('/api/v1/task/list', {
    method: 'POST',
    body: JSON.stringify(params),
  })
}

export async function getTaskDetail(taskId) {
  return request(`/api/v1/task/detail?task_id=${taskId}`)
}

export function createTaskStream(params, onEvent, onError, onDone) {
  const token = localStorage.getItem('access_token') || ''
  const controller = new AbortController()

  fetch('/api/v1/task', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ ...params, stream: true }),
    signal: controller.signal,
  })
    .then(async (resp) => {
      const reader = resp.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed.startsWith('data: ')) continue
          const jsonStr = trimmed.slice(6)
          try {
            const parsed = JSON.parse(jsonStr)
            if (parsed.code === 200 && parsed.data) {
              onEvent(parsed.data)
            }
          } catch (e) {
            console.warn('SSE parse error:', e)
          }
        }
      }

      if (onDone) onDone()
    })
    .catch((e) => {
      if (e.name !== 'AbortError' && onError) {
        onError(e)
      }
    })

  return controller
}
