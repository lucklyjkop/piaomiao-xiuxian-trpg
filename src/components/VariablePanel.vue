<template>
  <div class="panel-card">
    <div class="panel-title"><i class="fas fa-database"></i> 变量系统<span class="var-count">{{ displayVars.length }}</span></div>
    <div class="var-list custom-scroll" v-if="displayVars.length > 0">
      <div v-for="v in displayVars.slice(0, 30)" :key="v.key" class="var-item" :title="v.desc || v.key">
        <div class="var-header">
          <span class="var-key">{{ v.key }}</span>
          <span class="var-source" v-if="v.source === 'core'" title="核心属性">
            <i class="fas fa-heart"></i>
          </span>
          <span class="var-source" v-else-if="v.source === 'attr'" title="基础属性">
            <i class="fas fa-dumbbell"></i>
          </span>
          <span class="var-source" v-else-if="v.source === 'global'" title="全局变量">
            <i class="fas fa-globe"></i>
          </span>
          <span class="var-source" v-else title="其他">
            <i class="fas fa-tag"></i>
          </span>
        </div>
        <span class="var-value" :class="getValueClass(v.value)">{{ formatValue(v.value) }}</span>
        <span v-if="v.desc" class="var-desc">{{ v.desc }}</span>
      </div>
    </div>
    <div v-else class="no-vars"><i class="fas fa-code"></i><span>暂无变量</span><p>游戏进行中自动记录</p></div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useGameStore } from '../stores/gameStore.js'
import { getDisplayVariables } from '../composables/useVariableSystem.js'

const store = useGameStore()

const displayVars = computed(() => getDisplayVariables())

function formatValue(val) {
  if (typeof val === 'boolean') return val ? 'true' : 'false'
  if (typeof val === 'number' && !Number.isInteger(val)) return val.toFixed(2)
  if (typeof val === 'object' && val !== null) return JSON.stringify(val).slice(0, 30)
  if (val === null || val === undefined) return '-'
  return String(val).slice(0, 40)
}

function getValueClass(val) {
  if (typeof val === 'number') return 'num'
  if (typeof val === 'boolean') return val ? 'bool-true' : 'bool-false'
  if (typeof val === 'string') return 'str'
  return 'obj'
}
</script>

<style scoped>
.panel-card { padding: 12px; border-bottom: 1px solid rgba(212,168,83,0.08); }
.panel-title { font-size: 12px; color: #d4a853; letter-spacing: 1px; margin-bottom: 8px; display: flex; align-items: center; gap: 6px; }
.var-count { font-size: 10px; color: rgba(212,168,83,0.5); padding: 1px 6px; background: rgba(212,168,83,0.1); border-radius: 8px; }
.var-list { display: flex; flex-direction: column; gap: 2px; max-height: 220px; overflow-y: auto; }
.custom-scroll::-webkit-scrollbar { width: 3px; }
.custom-scroll::-webkit-scrollbar-thumb { background: rgba(212,168,83,0.2); border-radius: 2px; }
.var-item { padding: 5px 8px; font-size: 11px; border-radius: 3px; display: flex; flex-direction: column; gap: 1px; }
.var-item:hover { background: rgba(212,168,83,0.04); }
.var-header { display: flex; justify-content: space-between; align-items: center; }
.var-key { color: rgba(184,168,144,0.75); font-family: 'Consolas', monospace; font-weight: 600; font-size: 10px; }
.var-source { font-size: 8px; color: rgba(184,168,144,0.3); }
.var-value { font-weight: 600; font-size: 13px; }
.var-value.num { color: #60a5fa; } .var-value.str { color: #4ade80; }
.var-value.bool-true { color: #22c55e; } .var-value.bool-false { color: #ef4444; }
.var-value.obj { color: #c084fc; }
.var-desc { font-size: 9px; color: rgba(184,168,144,0.35); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.no-vars { text-align: center; padding: 16px; color: rgba(184,168,144,0.3); font-size: 11px; }
.no-vars i { font-size: 18px; display: block; margin-bottom: 6px; }
.no-vars p { font-size: 10px; margin-top: 4px; }
</style>
