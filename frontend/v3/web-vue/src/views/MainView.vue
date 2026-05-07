<template>
  <div class="page">
    <header class="topbar">
      <div>
        <h1>多智能体语义通信系统</h1>
      </div>
      <div class="stats-inline">
        <div class="stat" v-for="s in summaryStats" :key="s.label">
          <span class="label">{{ s.label }}</span>
          <span class="value">{{ s.value }}</span>
        </div>
      </div>
      <div class="display-controls">
        <label class="toggle-switch">
          <input type="checkbox" v-model="showExplanation" />
          <span class="toggle-slider"></span>
          <span class="toggle-label">讲解提示</span>
        </label>
      </div>
    </header>

    <section class="floating-explanation card" v-if="showExplanation">
      <h3>讲解提示</h3>
      <p>{{ store.currentExplanation }}</p>
    </section>

    <section
      class="fault-banner fault-banner-floating"
      :class="{ hidden: !store.activeFault, flash: store.activeFault && store.alertFlash }"
    >
      <strong>灰度故障处理中：</strong>
      <span>{{ store.activeFault ? store.activeFault.name : '-' }}</span>
    </section>

    <section class="task-status-panel card">
      <div class="status-header">
        <h3>系统状态</h3>
        <div class="action-buttons">
          <button @click="openMonitor">任务管理</button>
          <button @click="openSemantic">语义消息</button>
        </div>
      </div>
      
      <!-- 智能状态显示 -->
      <div class="status-display" :class="systemStatus.type">
        <div class="status-title">{{ systemStatus.title }}</div>
        <div class="status-message">{{ systemStatus.message }}</div>
        <div class="status-description">{{ systemStatus.description }}</div>
      </div>
      
      <!-- 任务详细信息 -->
      <div class="task-info" v-if="showTaskDetails">
        <div class="task-detail">
          <label>任务ID：</label>
          <span class="task-id">{{ currentTaskId }}</span>
        </div>
        <div class="task-detail">
          <label>状态：</label>
          <span class="task-status" :class="taskStatusClass">{{ taskStatusText }}</span>
        </div>
        <div class="task-detail" v-if="taskProgress">
          <label>进度：</label>
          <span class="task-progress">{{ taskProgress }}</span>
        </div>
      </div>
      
      <!-- 操作引导 -->
      <div class="guidance-section" v-if="showGuidance">
        <div class="guidance-title">操作指南</div>
        <div class="guidance-steps">
          <div class="guidance-step">
            <span class="step-number">1</span>
            <span class="step-text">点击"任务管理"按钮</span>
          </div>
          <div class="guidance-step">
            <span class="step-number">2</span>
            <span class="step-text">在任务管理页面创建检测任务</span>
          </div>
          <div class="guidance-step">
            <span class="step-number">3</span>
            <span class="step-text">返回此页面自动观看动画演示</span>
          </div>
        </div>
      </div>
    </section>

    <section class="card stage-card">
      <h2>正常状态流转</h2>
      <div class="stage-flow">
        <div
          v-for="(s, idx) in stageNodes"
          :key="s"
          class="stage-node"
          :class="{ active: idx === currentStageIndex, done: idx < currentStageIndex }"
        >
          <div class="k">阶段 {{ idx + 1 }}</div>
          <div class="v">{{ stageLabels[s] }}</div>
        </div>
      </div>
    </section>

    <main class="layout layout-three-columns">
      <aside class="side left-side">
        <section class="card fixed-card">
          <h2>当前工件</h2>
          <div class="kv-list fixed-card-body" v-if="store.currentWorkpiece">
            <div class="kv-key">ID</div><div>{{ store.currentWorkpiece.id }}</div>
            <div class="kv-key">物料</div><div>{{ store.currentWorkpiece.material_name }}</div>
            <div class="kv-key">阶段</div><div>{{ stageLabels[store.currentWorkpiece.stage] || store.currentWorkpiece.stage }}</div>
            <div class="kv-key">识别类型</div><div>{{ store.currentWorkpiece.category }}</div>
            <div class="kv-key">置信度</div><div>{{ pretty(store.currentWorkpiece.vision_confidence) }}</div>
            <div class="kv-key">缺陷</div><div>{{ store.currentWorkpiece.defect_label }}</div>
            <div class="kv-key">区域</div><div>{{ store.currentWorkpiece.current_area }}</div>
            <div class="kv-key">结果区域</div><div>{{ store.currentWorkpiece.result_area || '-' }}</div>
            <div class="kv-key">最终状态</div><div>{{ store.currentWorkpiece.final_status }}</div>
          </div>
          <div class="kv-list fixed-card-body" v-else>
            <div class="kv-key">当前工件</div><div>无</div>
          </div>
        </section>
        <section class="card fixed-card">
          <h2>语义通信优势提示</h2>
          <div class="kv-list fixed-card-body">
            <div class="kv-key">语义消息数</div><div>{{ store.semanticStats.message_count }}</div>
            <div class="kv-key">故障相关消息</div><div>{{ store.semanticStats.fault_message_count }}</div>
            <div class="kv-key">语义字节</div><div>{{ store.semanticStats.semantic_bytes }}</div>
            <div class="kv-key">估算原始字节</div><div>{{ store.semanticStats.raw_equivalent_bytes }}</div>
            <div class="kv-key">降载比例</div><div>{{ store.reductionPercent }}</div>
          </div>
        </section>
      </aside>

      <section class="scene card center-scene">
        <div class="scene-header">
          <h2>当前执行场景</h2>
          <div class="badge" :class="{ running: store.running }">
            {{ store.running ? `运行中 · ${store.intervalSec.toFixed(1)} 秒/步` : '已暂停' }}
          </div>
        </div>
        <div class="scene-board" ref="sceneBoard">
          <div
            v-for="zone in zones"
            :key="zone.area"
            class="zone"
            :class="[zone.cls, { 'active-zone': zone.area === highlightArea }]"
            :data-area="zone.area"
          >
            <span class="zone-title">{{ zone.label }}</span>
            <span class="zone-count">{{ areaCounts[zone.area] || 0 }}</span>
            <div class="zone-items">
              <span
                v-for="item in getZonePreviews(zone.area)"
                :key="item.id"
                class="zone-item"
                :class="[inventoryClass(item), { active: item.id === activeWorkpieceId }]"
                :title="`${item.id} / ${item.category || 'Unknown'} / ${item.stage}`"
              ></span>
              <span v-if="zoneOverflow(zone.area) > 0" class="zone-overflow">+{{ zoneOverflow(zone.area) }}</span>
            </div>
          </div>

          <div
            v-for="robot in robotPositions"
            :key="robot.id"
            class="robot"
            :class="[robot.cls, robotStateClass(robot.id)]"
            :id="`robot-${robot.id}`"
            :style="{ left: robot.left + 'px', top: robot.top + 'px' }"
            :data-robot="robot.id"
            :data-label="robot.label"
            :title="robotTitle(robot.id)"
          >
            <span class="robot-icon" aria-hidden="true"></span>
            <span class="robot-label">{{ robot.label }}</span>
          </div>

          <div
            v-if="store.currentWorkpiece"
            ref="workpieceEl"
            class="workpiece moving"
            :class="workpieceClass"
            :style="{ left: workpiecePos.x + 'px', top: workpiecePos.y + 'px' }"
          >{{ workpieceBadge }}</div>
          <div
            v-if="store.currentWorkpiece"
            ref="bubbleEl"
            class="bubble"
            :style="{ left: (workpiecePos.x + 48) + 'px', top: (workpiecePos.y - 8) + 'px' }"
          >
            <div><strong>{{ store.currentWorkpiece.id }}</strong></div>
            <div>{{ store.currentWorkpiece.material_name }}</div>
            <div>{{ stageLabels[store.currentWorkpiece.stage] || store.currentWorkpiece.stage }}</div>
          </div>
        </div>
      </section>

      <aside class="side right-side">
        <section class="card fixed-card">
          <h2>故障处理过程</h2>
          <div class="fault-process fixed-card-body" v-if="store.activeFault">
            <div
              v-for="(phase, idx) in store.faultPhases"
              :key="idx"
              class="process-step"
              :class="{ done: idx < store.activeFault.completed_count, active: idx === store.activeFault.current_step_index }"
            >
              <div class="t1">阶段 {{ idx + 1 }}</div>
              <div class="t2">{{ phase }}</div>
              <div class="t3">{{ store.activeFault.steps[idx] ? store.activeFault.steps[idx].summary : '-' }}</div>
            </div>
          </div>
          <div class="fault-process fixed-card-body" v-else>
            <div class="fault-method-empty">当前无活动灰度故障。</div>
          </div>
        </section>
        <section class="card fixed-card">
          <h2>当前处理方法</h2>
          <div class="fixed-card-body fault-method-empty" v-if="!store.activeFault">当前无活动灰度故障。</div>
          <div class="fixed-card-body" v-else>
            <div class="method-card">
              <div class="title">{{ store.activeFault.name }}｜{{ store.activeFault.current_step.phase }}</div>
              <div class="sub"><strong>当前处理方法：</strong>{{ store.activeFault.current_step.method }}</div>
              <div class="sub"><strong>当前语义消息：</strong>{{ store.activeFault.current_step.sender }} → {{ store.activeFault.current_step.receiver }} ｜ {{ store.activeFault.current_step.msg_type }}</div>
              <div class="sub"><strong>当前语义载荷：</strong><code>{{ JSON.stringify(store.activeFault.current_step.semantic_payload) }}</code></div>
            </div>
          </div>
        </section>
      </aside>
    </main>

    <section class="bottom-dual-row">
      <section class="card recent-events-wide-card">
        <h2>最近事件</h2>
        <div class="event-feed recent-events-wide-body">
          <div v-for="(e, idx) in store.events" :key="idx" class="event-item">{{ e }}</div>
        </div>
      </section>

      <section class="card benefit-wide-row">
        <h2>语义通信优势</h2>
        <div class="benefit-wide-body fault-method-empty" v-if="!store.activeFault">等待注入故障后展示。</div>
        <div class="benefit-wide-body" v-else>
          <div class="benefit-hero">
            <div class="benefit-title">语义通信优势</div>
            <div class="benefit-subtitle">高效通信技术展示</div>
            <div class="benefit-summary">{{ store.activeFault.why }}</div>
            <div class="benefit-compare">
              <div class="benefit-pane semantic-pane">
                <div class="benefit-pane-title">语义通信</div>
                <div class="benefit-metric">{{ store.activeFault.current_step.semantic_bytes }} B</div>
                <div class="benefit-desc">
                  只交换故障对象、风险等级、目标动作、证据引用等"意义信息"，
                  接收方拿到消息后可以直接进入诊断、协商或恢复动作。
                </div>
                <div class="benefit-list">
                  <div>• 当前消息类型：<strong>{{ store.activeFault.current_step.msg_type }}</strong></div>
                  <div>• 发送方：<strong>{{ store.activeFault.current_step.sender }}</strong></div>
                  <div>• 接收方：<strong>{{ store.activeFault.current_step.receiver }}</strong></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { useMainStore } from '../stores/mainStore'
import { useTaskStore } from '../stores/taskStore'
import { cancelTask } from '../api/task'
import {
  AREA_POS,
  STAGE_ORDER,
  STAGE_LABELS,
  pretty,
  inventoryClass,
  normalizeStageForFlow,
} from '../utils/helpers'

const store = useMainStore()
const taskStore = useTaskStore()
const sceneBoard = ref(null)
const workpieceEl = ref(null)
const bubbleEl = ref(null)
let timer = null
let statusTimer = null
let lastWorkpieceId = ''

// 显示控制状态
const showExplanation = ref(true)

// 本地存储功能
function loadDisplaySettings() {
  const saved = localStorage.getItem('displaySettings')
  if (saved) {
    const settings = JSON.parse(saved)
    showExplanation.value = settings.showExplanation !== false // 默认true
  }
}

function saveDisplaySettings() {
  const settings = {
    showExplanation: showExplanation.value
  }
  localStorage.setItem('displaySettings', JSON.stringify(settings))
}

// 监听显示设置变化
watch(showExplanation, (newValue) => {
  saveDisplaySettings()
})

// 任务相关状态
const currentTaskId = ref('')
const taskStatus = ref('')

const stageOrder = STAGE_ORDER
const stageLabels = STAGE_LABELS
const stageNodes = STAGE_ORDER

const zones = [
  { area: 'Feed_Zone_1', label: '来料区', cls: 'feed' },
  { area: 'Inspect_Zone_1', label: '检测区', cls: 'inspect' },
  { area: 'Buffer_Zone_1', label: '缓存区', cls: 'buffer' },
  { area: 'Recheck_Zone_1', label: '复检区', cls: 'recheck' },
  { area: 'Bin_A', label: 'A料框', cls: 'bin-a' },
  { area: 'Bin_B', label: 'B料框', cls: 'bin-b' },
  { area: 'Bin_NG', label: 'NG区', cls: 'bin-ng' },
]

const summaryStats = computed(() => [
  { label: '总物料', value: store.summary.total },
  { label: '待处理', value: store.summary.queued },
  { label: '处理中', value: store.summary.running },
  { label: '已完成', value: store.summary.completed },
  { label: 'A料框', value: `${store.bins.Bin_A.current}/${store.bins.Bin_A.capacity}` },
  { label: 'B料框', value: `${store.bins.Bin_B.current}/${store.bins.Bin_B.capacity}` },
  { label: 'NG料框', value: `${store.bins.Bin_NG.current}/${store.bins.Bin_NG.capacity}` },
])

// 任务相关计算属性
const hasActiveTask = computed(() => taskStatus.value === 'running')

const taskStatusText = computed(() => {
  switch (taskStatus.value) {
    case 'running': return '执行中'
    case 'succeeded': return '已完成'
    case 'failed': return '失败'
    case 'cancelled': return '已取消'
    default: return '未开始'
  }
})

const taskStatusClass = computed(() => `status-${taskStatus.value}`)

const taskProgress = computed(() => {
  if (!store.summary.total) return ''
  const progress = (store.summary.completed / store.summary.total) * 100
  return `${store.summary.completed}/${store.summary.total} (${progress.toFixed(1)}%)`
})

// 智能状态引导计算属性
const systemStatus = computed(() => {
  // 检查是否有正在执行的任务
  if (taskStatus.value === 'running' || store.summary.running > 0) {
    return {
      type: 'executing',
      title: '🟢 任务执行中',
      message: '动画实时展示任务执行过程',
      description: '系统正在处理检测任务，动画同步显示真实执行状态'
    }
  }
  
  // 检查是否有排队任务
  if (store.summary.queued > 0) {
    return {
      type: 'queued',
      title: '🟡 任务排队中',
      message: '任务已创建，正在排队等待执行',
      description: `当前有 ${store.summary.queued} 个任务在排队，请稍候...`
    }
  }
  
  // 检查是否有已完成任务
  if (store.summary.completed > 0 && store.summary.total > 0) {
    return {
      type: 'completed',
      title: '🔵 任务已完成',
      message: '检测任务执行完毕',
      description: `已完成 ${store.summary.completed}/${store.summary.total} 个工件检测`
    }
  }
  
  // 默认状态：无任务
  return {
    type: 'idle',
    title: '⚪ 系统就绪',
    message: '等待检测任务',
    description: '请前往任务管理页面创建检测任务开始演示'
  }
})

const showTaskDetails = computed(() => {
  return taskStatus.value === 'running' || taskStatus.value === 'succeeded' || taskStatus.value === 'failed'
})

const showGuidance = computed(() => {
  return systemStatus.value.type === 'idle' || systemStatus.value.type === 'queued'
})

const currentStageIndex = computed(() => {
  const stage = store.currentWorkpiece
    ? normalizeStageForFlow(store.currentWorkpiece.stage)
    : 'queued'
  return stageOrder.indexOf(stage)
})

const areaCounts = computed(() => store.areaInventory.counts || {})
const areaPreviews = computed(() => store.areaInventory.previews || {})
const activeWorkpieceId = computed(() => store.currentWorkpiece ? store.currentWorkpiece.id : null)

function getZonePreviews(area) {
  const list = areaPreviews.value[area] || []
  return list.slice(0, 30)
}

function zoneOverflow(area) {
  const count = areaCounts.value[area] || 0
  const visible = (areaPreviews.value[area] || []).slice(0, 30).length
  return count - visible
}

const highlightArea = computed(() => {
  return store.stageMeta?.highlight_area || (store.currentWorkpiece ? store.currentWorkpiece.current_area : null)
})

const workpieceClass = computed(() => {
  if (!store.currentWorkpiece) return ''
  const w = store.currentWorkpiece
  if (w.defect_label !== 'none') return 'ng'
  if (w.category === 'Type_A') return 'type-a'
  if (w.category === 'Type_B') return 'type-b'
  return ''
})

const workpieceBadge = computed(() => {
  if (!store.currentWorkpiece) return 'WP'
  return store.currentWorkpiece.id.replace('WP_', 'W')
})

const workpiecePos = computed(() => {
  if (!store.currentWorkpiece) return { x: 0, y: 0 }
  const area = store.currentWorkpiece.current_area
  return getAreaGeometry(area) || AREA_POS[area] || AREA_POS.Feed_Zone_1
})

function getAreaGeometry(areaName) {
  if (!sceneBoard.value) return null
  const zone = sceneBoard.value.querySelector(`[data-area="${areaName}"]`)
  const board = sceneBoard.value
  if (!zone || !board) return null

  const zr = zone.getBoundingClientRect()
  const br = board.getBoundingClientRect()

  const relLeft = zr.left - br.left
  const relTop = zr.top - br.top
  const width = zr.width
  const height = zr.height

  const isBin = areaName === 'Bin_A' || areaName === 'Bin_B' || areaName === 'Bin_NG'

  const workpieceX = isBin ? relLeft + width * 0.44 : relLeft + width * 0.38
  const workpieceY = relTop + height * 0.42
  const robotX = isBin ? relLeft - 6 : relLeft + width * 0.12
  const robotY = isBin ? relTop + height * 0.26 : relTop + height * 0.42

  return {
    x: Math.round(workpieceX),
    y: Math.round(workpieceY),
    robotX: Math.round(robotX),
    robotY: Math.round(robotY),
  }
}

const robotPositions = computed(() => {
  const w = store.currentWorkpiece
  const currentStage = w ? w.stage : 'queued'
  const targetArea = w ? (w.result_area || w.current_area) : null
  const af = store.activeFault

  let a1 = { left: 170, top: 310 }
  let a2 = { left: 560, top: 250 }
  let a3 = { left: 560, top: 505 }

  if (currentStage === 'feeding') {
    a1 = { left: AREA_POS.Feed_Zone_1.robotX, top: AREA_POS.Feed_Zone_1.robotY }
  } else if (currentStage === 'inspection') {
    const p = getAreaGeometry('Inspect_Zone_1') || AREA_POS.Inspect_Zone_1
    a1 = { left: p.robotX, top: p.robotY }
    a2 = { left: 620, top: 250 }
  } else if (currentStage === 'sorting') {
    if (targetArea && AREA_POS[targetArea]) {
      const p = getAreaGeometry(targetArea) || AREA_POS[targetArea]
      a2 = { left: p.robotX, top: p.robotY }
    } else {
      a2 = { left: AREA_POS.Inspect_Zone_1.robotX + 120, top: AREA_POS.Inspect_Zone_1.robotY }
    }
  } else if (currentStage === 'holding_recheck') {
    const p = getAreaGeometry('Recheck_Zone_1') || AREA_POS.Recheck_Zone_1
    a3 = { left: p.robotX, top: p.robotY }
  } else if (currentStage === 'holding_buffer') {
    const p = getAreaGeometry('Buffer_Zone_1') || AREA_POS.Buffer_Zone_1
    a3 = { left: p.robotX, top: p.robotY }
  } else if (currentStage === 'transit_final') {
    if (targetArea && AREA_POS[targetArea]) {
      const p = getAreaGeometry(targetArea) || AREA_POS[targetArea]
      a3 = { left: p.robotX, top: p.robotY }
    } else {
      a3 = { left: 650, top: 320 }
    }
  } else if (currentStage === 'final_sorting') {
    if (targetArea && AREA_POS[targetArea]) {
      const p = getAreaGeometry(targetArea) || AREA_POS[targetArea]
      a2 = { left: p.robotX, top: p.robotY }
    }
  } else if (currentStage === 'done' && w && AREA_POS[w.current_area]) {
    const currentArea = w.current_area
    if (['Feed_Zone_1', 'Inspect_Zone_1', 'Buffer_Zone_1', 'Recheck_Zone_1'].includes(currentArea)) {
      const p = getAreaGeometry(currentArea) || AREA_POS[currentArea]
      a3 = { left: p.robotX, top: p.robotY }
    } else {
      const p = getAreaGeometry(currentArea) || AREA_POS[currentArea]
      a2 = { left: p.robotX, top: p.robotY }
    }
  }

  if (af) {
    const step = af.current_step
    if (step.receiver === 'Arm_A1') a1 = { left: AREA_POS.Feed_Zone_1.robotX, top: AREA_POS.Feed_Zone_1.robotY }
    if (step.receiver === 'Arm_A2') a2 = { left: AREA_POS.Inspect_Zone_1.robotX + 60, top: AREA_POS.Inspect_Zone_1.robotY }
    if (step.receiver === 'Arm_A3') a3 = { left: AREA_POS.Buffer_Zone_1.robotX, top: AREA_POS.Buffer_Zone_1.robotY - 20 }
  }

  return [
    { id: 'Arm_A1', label: 'A1', cls: 'a1', ...a1 },
    { id: 'Arm_A2', label: 'A2', cls: 'a2', ...a2 },
    { id: 'Arm_A3', label: 'A3', cls: 'a3', ...a3 },
  ]
})

function robotStateClass(id) {
  const r = store.robots.find(r => r.id === id)
  if (!r) return 'idle'
  if (r.state === 'busy') return 'busy'
  if (r.state === 'error') return 'error'
  if (r.state === 'recovery') return 'recovery'
  return 'idle'
}

function robotTitle(id) {
  const r = store.robots.find(r => r.id === id)
  if (!r) return id
  return `${r.label || r.id} / ${r.state}${r.task ? ' / ' + r.task : ''}`
}

// 任务状态管理函数
function updateTaskStatus() {
  if (currentTaskId.value && taskStore.tasks.length > 0) {
    const currentTask = taskStore.tasks.find(t => t.task_id === currentTaskId.value)
    if (currentTask) {
      taskStatus.value = currentTask.status
      if (currentTask.status === 'succeeded' || currentTask.status === 'failed') {
        // 任务完成，停止状态更新
        if (statusTimer) {
          clearInterval(statusTimer)
          statusTimer = null
        }
      }
    }
  }
}



function openMonitor() {
  window.open('/monitor', '_blank', 'width=1400,height=900')
}

function openSemantic() {
  window.open('/semantic', '_blank', 'width=1400,height=920')
}

function snapWorkpieceToArea(badge, bubble, pos) {
  badge.style.transition = 'none'
  bubble.style.transition = 'none'

  badge.style.left = `${pos.x}px`
  badge.style.top = `${pos.y}px`
  bubble.style.left = `${pos.x + 48}px`
  bubble.style.top = `${pos.y - 8}px`

  void badge.offsetWidth
  void bubble.offsetWidth

  badge.style.transition = ''
  bubble.style.transition = ''
}

watch(
  () => store.currentWorkpiece,
  (w) => {
    if (!w) {
      lastWorkpieceId = ''
      return
    }
    const isNewCycle = lastWorkpieceId !== w.id
    lastWorkpieceId = w.id
    if (isNewCycle && workpieceEl.value && bubbleEl.value) {
      const startPos = getAreaGeometry('Feed_Zone_1') || AREA_POS.Feed_Zone_1
      nextTick(() => {
        if (workpieceEl.value && bubbleEl.value) {
          snapWorkpieceToArea(workpieceEl.value, bubbleEl.value, startPos)
        }
      })
    }
  }
)

onMounted(async () => {
  // 加载用户显示设置
  loadDisplaySettings()
  
  // 立即加载初始数据
  await Promise.all([
    store.refresh(),
    taskStore.fetchTasks()
  ])
  
  // 检查是否有正在执行的任务
  const runningTask = taskStore.tasks.find(t => t.status === 'running')
  if (runningTask) {
    currentTaskId.value = runningTask.task_id
    taskStatus.value = 'running'
  }
  
  // 每秒刷新状态数据
  timer = setInterval(() => store.refresh(), 1000)
  
  // 每5秒更新任务状态
  statusTimer = setInterval(updateTaskStatus, 5000)
  
  // 额外立即刷新一次，确保状态最新
  setTimeout(() => {
    store.refresh()
    updateTaskStatus()
  }, 500)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
  if (statusTimer) clearInterval(statusTimer)
  taskStore.stopStream()
  document.body.classList.remove('global-fault')
})

watch(
  () => [store.activeFault, store.alertFlash],
  ([af, flash]) => {
    document.body.classList.toggle('global-fault', !!af && !!flash)
  }
)
</script>
