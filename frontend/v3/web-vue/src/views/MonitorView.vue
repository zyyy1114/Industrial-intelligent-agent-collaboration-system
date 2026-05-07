<template>
  <div class="page">
    <header class="topbar">
      <div>
        <h1>100个物料结果监控</h1>
        <p>单独窗口展示所有物料状态与结果</p>
      </div>
      <div class="refresh-indicator">
        <span
          class="status-dot"
          :class="{ active: store.isRefreshing, inactive: !store.isRefreshing }"
        ></span>
        <span>{{ store.isRefreshing ? '自动刷新：开启 (1200ms)' : '自动刷新：关闭' }}</span>
      </div>
      <div class="stats-inline">
        <div class="stat" v-for="s in summaryStats" :key="s.label">
          <span class="label">{{ s.label }}</span>
          <span class="value">{{ s.value }}</span>
        </div>
      </div>
    </header>
    <section class="card">
      <div class="table-wrap">
        <table class="monitor-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>物料名</th>
              <th>名义类型</th>
              <th>识别类型</th>
              <th>当前区域</th>
              <th>阶段</th>
              <th>最终状态</th>
              <th>结果区域</th>
              <th>置信度</th>
              <th>缺陷</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in store.items" :key="item.id">
              <td>{{ item.id }}</td>
              <td>{{ item.material_name }}</td>
              <td>{{ item.nominal_type }}</td>
              <td>{{ item.category }}</td>
              <td>{{ item.current_area }}</td>
              <td>{{ item.stage }}</td>
              <td>{{ item.final_status }}</td>
              <td>{{ item.result_area || '-' }}</td>
              <td>{{ item.vision_confidence ? item.vision_confidence.toFixed(2) : '-' }}</td>
              <td>{{ item.defect_label }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted } from 'vue'
import { useMonitorStore } from '../stores/monitorStore'

const store = useMonitorStore()
let timer = null

const summaryStats = computed(() => [
  { label: '总数', value: store.summary.total },
  { label: '待处理', value: store.summary.queued },
  { label: '处理中', value: store.summary.running },
  { label: '已完成', value: store.summary.completed },
  { label: 'A料框', value: `${store.bins.Bin_A.current}/${store.bins.Bin_A.capacity}` },
  { label: 'B料框', value: `${store.bins.Bin_B.current}/${store.bins.Bin_B.capacity}` },
  { label: 'NG区', value: `${store.bins.Bin_NG.current}/${store.bins.Bin_NG.capacity}` },
])

onMounted(async () => {
  await store.refresh()
  timer = setInterval(() => store.refresh(), 1200)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>
