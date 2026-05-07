import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { fetchJSON } from '../utils/helpers'

export const useMainStore = defineStore('main', () => {
  const summary = ref({ total: 0, queued: 0, running: 0, completed: 0 })
  const bins = ref({
    Bin_A: { capacity: 34, current: 0 },
    Bin_B: { capacity: 34, current: 0 },
    Bin_NG: { capacity: 20, current: 0 },
  })
  const workpieces = ref([])
  const areaInventory = ref({ counts: {}, previews: {} })
  const events = ref([])
  const activeFault = ref(null)
  const alertFlash = ref(false)
  const faultPhases = ref([])
  const semanticStats = ref({
    message_count: 0,
    fault_message_count: 0,
    semantic_bytes: 0,
    raw_equivalent_bytes: 0,
    reduction_ratio: 0,
  })
  const robots = ref([
    { id: 'Arm_A1', label: 'A1 上料臂', state: 'idle', task: null },
    { id: 'Arm_A2', label: 'A2 分拣臂', state: 'idle', task: null },
    { id: 'Arm_A3', label: 'A3 恢复臂', state: 'idle', task: null },
  ])
  const stageMeta = ref({})
  const running = ref(false)
  const currentExplanation = ref('等待开始。')
  const intervalSec = ref(4.2)
  const lastWorkpieceId = ref('')

  const currentWorkpiece = computed(() => {
    return workpieces.value && workpieces.value.length ? workpieces.value[0] : null
  })

  const reductionPercent = computed(() => {
    return ((semanticStats.value.reduction_ratio || 0) * 100).toFixed(2) + '%'
  })

  async function refresh() {
    try {
      const data = await fetchJSON('/api/state')
      summary.value = data.summary
      bins.value = data.bins
      workpieces.value = data.workpieces
      areaInventory.value = data.area_inventory
      events.value = data.events
      activeFault.value = data.active_fault
      alertFlash.value = data.alert_flash
      faultPhases.value = data.fault_phases
      semanticStats.value = data.semantic_stats
      robots.value = data.robots
      stageMeta.value = data.stage_meta
      running.value = data.running
      currentExplanation.value = data.current_explanation
      intervalSec.value = data.interval_sec
    } catch (e) {
      console.error('刷新失败:', e)
    }
  }

  return {
    summary,
    bins,
    workpieces,
    areaInventory,
    events,
    activeFault,
    alertFlash,
    faultPhases,
    semanticStats,
    robots,
    stageMeta,
    running,
    currentExplanation,
    intervalSec,
    lastWorkpieceId,
    currentWorkpiece,
    reductionPercent,
    refresh,
  }
})
