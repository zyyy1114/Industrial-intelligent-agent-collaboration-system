import { defineStore } from 'pinia'
import { ref } from 'vue'
import { fetchJSON } from '../utils/helpers'

export const useMonitorStore = defineStore('monitor', () => {
  const summary = ref({ total: 0, queued: 0, running: 0, completed: 0 })
  const bins = ref({
    Bin_A: { capacity: 34, current: 0 },
    Bin_B: { capacity: 34, current: 0 },
    Bin_NG: { capacity: 20, current: 0 },
  })
  const items = ref([])
  const isRefreshing = ref(false)

  async function refresh() {
    isRefreshing.value = true
    try {
      const data = await fetchJSON('/api/monitor')
      summary.value = data.summary
      bins.value = data.bins
      items.value = data.items
    } catch (e) {
      console.error('刷新失败:', e)
    } finally {
      setTimeout(() => { isRefreshing.value = false }, 300)
    }
  }

  return { summary, bins, items, isRefreshing, refresh }
})
