import { defineStore } from 'pinia'
import { ref } from 'vue'
import { fetchJSON } from '../utils/helpers'

export const useSemanticStore = defineStore('semantic', () => {
  const messages = ref([])
  const stats = ref({
    message_count: 0,
    fault_message_count: 0,
    semantic_bytes: 0,
    raw_equivalent_bytes: 0,
    reduction_ratio: 0,
  })
  const selectedMessage = ref(null)
  const isRefreshing = ref(false)

  async function refresh() {
    isRefreshing.value = true
    try {
      const [messageData, statsData] = await Promise.all([
        fetchJSON('/api/semantic/messages'),
        fetchJSON('/api/semantic/stats'),
      ])
      stats.value = statsData.stats
      messages.value = messageData.messages
      if (messages.value.length) {
        selectedMessage.value = messages.value[0]
      }
    } catch (e) {
      console.error('刷新失败:', e)
    } finally {
      setTimeout(() => { isRefreshing.value = false }, 300)
    }
  }

  function selectMessage(msg) {
    selectedMessage.value = msg
  }

  return { messages, stats, selectedMessage, isRefreshing, refresh, selectMessage }
})
