<template>
  <div class="page">
    <header class="topbar">
      <div>
        <h1>语义消息窗口</h1>
        <p>突出展示 fault_alert / diagnosis_request / status_summary / mitigation_plan / recovery_commit</p>
      </div>
      <div class="refresh-indicator">
        <span
          class="status-dot"
          :class="{ active: store.isRefreshing, inactive: !store.isRefreshing }"
        ></span>
        <span>{{ store.isRefreshing ? '自动刷新：开启 (1200ms)' : '自动刷新：关闭' }}</span>
      </div>
      <div class="stats-inline">
        <div class="stat" v-for="s in statsDisplay" :key="s.label">
          <span class="label">{{ s.label }}</span>
          <span class="value">{{ s.value }}</span>
        </div>
      </div>
    </header>
    <main class="semantic-layout">
      <section class="card">
        <h2>消息流</h2>
        <div class="semantic-list">
          <div
            v-for="(msg, idx) in store.messages"
            :key="idx"
            class="semantic-card"
            :class="{ fault: isFaultMsg(msg.msg_type) }"
            @click="store.selectMessage(msg)"
          >
            <div class="meta">{{ formatTime(msg.timestamp) }} · {{ msg.sender }} → {{ msg.receiver }}</div>
            <div class="title">{{ msg.msg_type }} · {{ msg.object_id }}</div>
            <div class="summary">{{ summarize(msg) }}</div>
          </div>
        </div>
      </section>
      <section class="card">
        <h2>消息详情</h2>
        <pre class="semantic-detail">{{ store.selectedMessage ? JSON.stringify(store.selectedMessage, null, 2) : '点击左侧消息查看详情' }}</pre>
      </section>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted } from 'vue'
import { useSemanticStore } from '../stores/semanticStore'
import { formatBytes, summarize } from '../utils/helpers'

const store = useSemanticStore()
let timer = null

const FAULT_MSG_TYPES = ['fault_alert', 'diagnosis_request', 'status_summary', 'mitigation_plan', 'recovery_commit']

function isFaultMsg(msgType) {
  return FAULT_MSG_TYPES.includes(msgType)
}

function formatTime(timestamp) {
  if (!timestamp) return '-'
  const ms = timestamp > 1e12 ? timestamp : timestamp * 1000
  return new Date(ms).toLocaleTimeString()
}

const statsDisplay = computed(() => {
  const s = store.stats
  const ratio = ((s.reduction_ratio || 0) * 100).toFixed(2) + '%'
  return [
    { label: '消息数', value: s.message_count },
    { label: '故障消息', value: s.fault_message_count },
    { label: '语义字节', value: formatBytes(s.semantic_bytes) },
    { label: '原始字节', value: formatBytes(s.raw_equivalent_bytes) },
    { label: '降载比例', value: ratio },
  ]
})

onMounted(async () => {
  await store.refresh()
  timer = setInterval(() => store.refresh(), 1200)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>
