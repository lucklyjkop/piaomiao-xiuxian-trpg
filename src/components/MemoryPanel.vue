<template>
  <div class="panel-card">
    <div class="panel-title"><i class="fas fa-brain"></i> 记忆系统<span class="mem-count">{{ store.memories.length }}</span></div>
    <div class="mem-list custom-scroll" v-if="store.memories.length > 0">
      <div v-for="(mem, idx) in recentMemories" :key="idx" class="mem-item" :class="'mem-' + mem.type">
        <div class="mem-type"><i :class="getTypeIcon(mem.type)"></i> {{ getTypeLabel(mem.type) }}</div>
        <div class="mem-content">{{ mem.content }}</div>
        <div class="mem-time" v-if="mem.timestamp">{{ formatTime(mem.timestamp) }}</div>
      </div>
    </div>
    <div v-else class="no-mems"><i class="fas fa-scroll"></i><span>暂无记忆</span><p>关键事件将自动记录</p></div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useGameStore } from '../stores/gameStore.js'
const store = useGameStore()
const recentMemories = computed(() => [...store.memories].reverse().slice(0, 20))
function getTypeLabel(type) {
  const labels = { background: '身世', event: '事件', milestone: '里程碑', npc: '人物', quest: '任务', discovery: '发现' }
  return labels[type] || type
}
function getTypeIcon(type) {
  const icons = { background: 'fa-book', event: 'fa-calendar', milestone: 'fa-flag', npc: 'fa-user-friends', quest: 'fa-tasks', discovery: 'fa-lightbulb' }
  return 'fas ' + (icons[type] || 'fa-circle')
}
function formatTime(ts) {
  if (!ts) return ''
  const d = new Date(ts); const diff = Date.now() - d
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前'
  if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前'
  return d.toLocaleDateString('zh-CN')
}
</script>

<style scoped>
.panel-card { padding: 12px; flex: 1; }
.panel-title { font-size: 12px; color: #d4a853; letter-spacing: 1px; margin-bottom: 8px; display: flex; align-items: center; gap: 6px; }
.mem-count { font-size: 10px; color: rgba(212,168,83,0.5); padding: 1px 6px; background: rgba(212,168,83,0.1); border-radius: 8px; }
.mem-list { display: flex; flex-direction: column; gap: 4px; max-height: 300px; overflow-y: auto; }
.custom-scroll::-webkit-scrollbar { width: 3px; }
.custom-scroll::-webkit-scrollbar-thumb { background: rgba(212,168,83,0.2); border-radius: 2px; }
.mem-item { padding: 6px 8px; border-left: 2px solid rgba(212,168,83,0.3); border-radius: 0 4px 4px 0; font-size: 11px; transition: all 0.2s; }
.mem-item:hover { background: rgba(212,168,83,0.04); }
.mem-item.mem-milestone { border-left-color: #ffd700; } .mem-item.mem-quest { border-left-color: #60a5fa; }
.mem-item.mem-event { border-left-color: #d4a853; } .mem-item.mem-npc { border-left-color: #c084fc; }
.mem-item.mem-background { border-left-color: rgba(212,168,83,0.3); }
.mem-type { font-size: 9px; color: rgba(212,168,83,0.5); letter-spacing: 1px; margin-bottom: 2px; display: flex; align-items: center; gap: 4px; }
.mem-content { color: rgba(184,168,144,0.8); line-height: 1.4; }
.mem-time { font-size: 9px; color: rgba(184,168,144,0.3); margin-top: 2px; }
.no-mems { text-align: center; padding: 16px; color: rgba(184,168,144,0.3); font-size: 11px; }
.no-mems i { font-size: 18px; display: block; margin-bottom: 6px; }
.no-mems p { font-size: 10px; margin-top: 4px; }
</style>
