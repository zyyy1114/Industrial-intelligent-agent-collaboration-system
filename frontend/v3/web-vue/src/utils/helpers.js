export const AREA_POS = {
  Feed_Zone_1: { x: 115, y: 145, robotX: 170, robotY: 220 },
  Inspect_Zone_1: { x: 390, y: 145, robotX: 520, robotY: 150 },
  Buffer_Zone_1: { x: 390, y: 385, robotX: 520, robotY: 405 },
  Recheck_Zone_1: { x: 115, y: 385, robotX: 170, robotY: 405 },
  Bin_A: { x: 650, y: 95, robotX: 615, robotY: 112 },
  Bin_B: { x: 650, y: 250, robotX: 615, robotY: 267 },
  Bin_NG: { x: 650, y: 405, robotX: 615, robotY: 422 },
}

export const STAGE_ORDER = ['queued', 'feeding', 'inspection', 'sorting', 'done']

export const STAGE_LABELS = {
  queued: '待处理',
  feeding: '上料',
  inspection: '检测',
  sorting: '分拣',
  holding_recheck: '复检暂存',
  holding_buffer: '缓存暂存',
  transit_final: '二次搬运',
  final_sorting: '二次分拣',
  done: '完成',
}

export function pretty(v) {
  if (v === null || v === undefined || v === '') return '-'
  if (typeof v === 'number') return Number.isInteger(v) ? `${v}` : v.toFixed(2)
  return `${v}`
}

export function inventoryClass(item) {
  if (!item) return ''
  if (item.defect_label && item.defect_label !== 'none') return 'ng'
  if (item.final_status === 'recheck' || item.stage === 'recheck') return 'recheck'
  if (item.final_status === 'buffered' || item.stage === 'buffer') return 'buffered'
  if (item.category === 'Type_A') return 'type-a'
  if (item.category === 'Type_B') return 'type-b'
  return ''
}

export function normalizeStageForFlow(stage) {
  if (['holding_recheck', 'holding_buffer'].includes(stage)) return 'inspection'
  if (['transit_final', 'final_sorting'].includes(stage)) return 'sorting'
  return stage
}

export function formatBytes(value) {
  if (value > 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(2)} MB`
  if (value > 1024) return `${(value / 1024).toFixed(2)} KB`
  return `${value} B`
}

export function summarize(msg) {
  const p = msg.semantic_payload || {}
  if (msg.msg_type === 'fault_alert') return `${p.fault_name || '-'} / step=${p.step || '-'}`
  if (msg.msg_type === 'diagnosis_request') return p.chain_line || JSON.stringify(p)
  if (msg.msg_type === 'status_summary') return p.chain_line || JSON.stringify(p)
  if (msg.msg_type === 'mitigation_plan') return p.chain_line || JSON.stringify(p)
  if (msg.msg_type === 'recovery_commit') return p.chain_line || JSON.stringify(p)
  if (msg.msg_type === 'task_intent') return `${p.intent || '-'} → ${p.target_area || '-'}`
  if (msg.msg_type === 'inspection_summary') return `${p.semantic_label || '-'} conf=${p.confidence ?? '-'} defect=${p.defect || '-'}`
  if (msg.msg_type === 'routing_decision') return `${p.target_area || '-'} / ${p.reason || '-'}`
  return JSON.stringify(p)
}

export async function fetchJSON(url, options = {}) {
  const token = localStorage.getItem('access_token')
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  const resp = await fetch(url, { ...options, headers })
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
