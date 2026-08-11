<template>
  <div class="npc-panel">
    <div class="panel-header">
      <span><i class="fas fa-users"></i> 周围人物</span>
      <span class="npc-count">{{ npcs.length }}</span>
    </div>

    <div class="npc-list custom-scroll" v-if="npcs.length > 0">
      <div
        v-for="npc in npcs"
        :key="npc.id"
        class="npc-card"
        :class="{ active: selectedNpc?.id === npc.id, hostile: npc.relation === 'hostile', friendly: npc.relation === 'friendly' }"
        @click="selectNpc(npc)"
      >
        <div class="npc-avatar">
          <i :class="getNpcIcon(npc)"></i>
        </div>
        <div class="npc-info">
          <div class="npc-name">{{ npc.name }}</div>
          <div class="npc-meta">
            <span class="npc-realm" v-if="npc.realm">{{ npc.realm }}期</span>
            <span class="npc-relation">{{ relationLabel(npc.relation) }}</span>
          </div>
        </div>
        <i v-if="selectedNpc?.id === npc.id" class="fas fa-chevron-right npc-arrow"></i>
      </div>
    </div>

    <div v-else class="no-npcs">
      <i class="fas fa-user-slash"></i>
      <span>附近暂无他人</span>
      <p>探索世界将遇到各路修士</p>
    </div>

    <!-- NPC详情面板 -->
    <Transition name="slide-up">
      <div v-if="selectedNpc" class="npc-detail">
        <div class="detail-top">
          <div class="detail-avatar">
            <i :class="getNpcIcon(selectedNpc)"></i>
          </div>
          <div class="detail-header">
            <h4>{{ selectedNpc.name }}</h4>
            <span class="detail-realm" v-if="selectedNpc.realm">{{ selectedNpc.realm }}期</span>
            <span class="detail-relation" :class="selectedNpc.relation">{{ relationLabel(selectedNpc.relation) }}</span>
          </div>
          <button class="detail-close" @click="selectedNpc = null"><i class="fas fa-times"></i></button>
        </div>

        <!-- 身份信息 -->
        <div class="npc-identity" v-if="selectedNpc.gender || selectedNpc.age || selectedNpc.identity">
          <span v-if="selectedNpc.gender" class="id-tag"><i class="fas fa-venus-mars"></i> {{ selectedNpc.gender }}</span>
          <span v-if="selectedNpc.age" class="id-tag"><i class="fas fa-hourglass-half"></i> {{ selectedNpc.age }}</span>
          <span v-if="selectedNpc.identity" class="id-tag"><i class="fas fa-id-badge"></i> {{ selectedNpc.identity }}</span>
        </div>

        <p class="detail-desc" v-if="selectedNpc.desc">{{ selectedNpc.desc }}</p>

        <!-- NPC变量 -->
        <div class="npc-vars" v-if="Object.keys(selectedNpc.variables || {}).length">
          <div class="section-label">状态变量</div>
          <div class="var-row" v-for="(v, k) in selectedNpc.variables" :key="k">
            <span class="var-label">{{ k }}</span>
            <span class="var-val">{{ v }}</span>
          </div>
        </div>

        <!-- NPC物品 -->
        <div class="npc-items" v-if="selectedNpc.items?.length">
          <div class="section-label">持有物品</div>
          <span v-for="item in selectedNpc.items" :key="item" class="item-tag">{{ item }}</span>
        </div>

        <!-- 对话入口 -->
        <button class="talk-btn" @click="talkToNpc(selectedNpc)">
          <i class="fas fa-comment"></i> 与之交谈
        </button>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useGameStore } from '../stores/gameStore.js'

const emit = defineEmits(['talkToNpc'])
const store = useGameStore()
const selectedNpc = ref(null)

const npcs = computed(() => store.surroundingNpcs || [])

function selectNpc(npc) {
  selectedNpc.value = selectedNpc.value?.id === npc.id ? null : npc
}

function talkToNpc(npc) {
  emit('talkToNpc', npc)
}

function getNpcIcon(npc) {
  const icons = {
    cultivator: 'fas fa-user',
    merchant: 'fas fa-store',
    elder: 'fas fa-user-tie',
    enemy: 'fas fa-skull',
    beast: 'fas fa-paw',
    fairy: 'fas fa-feather-alt'
  }
  return icons[npc.icon] || 'fas fa-user'
}

function relationLabel(r) {
  const labels = { friendly: '友善', neutral: '中立', hostile: '敌意', unknown: '未知' }
  return labels[r] || '中立'
}
</script>

<style scoped>
.npc-panel { height: 100%; display: flex; flex-direction: column; background: rgba(10,10,25,0.6); }
.panel-header { display: flex; justify-content: space-between; align-items: center; padding: 10px 12px; font-size: 12px; color: #d4a853; border-bottom: 1px solid rgba(212,168,83,0.1); }
.npc-count { font-size: 10px; padding: 1px 6px; background: rgba(212,168,83,0.1); border-radius: 8px; }
.npc-list { flex: 1; overflow-y: auto; padding: 6px; display: flex; flex-direction: column; gap: 4px; }
.custom-scroll::-webkit-scrollbar { width: 3px; }
.custom-scroll::-webkit-scrollbar-thumb { background: rgba(212,168,83,0.2); border-radius: 2px; }

.npc-card { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 6px; cursor: pointer; border: 1px solid transparent; transition: all 0.15s; }
.npc-card:hover { background: rgba(212,168,83,0.04); border-color: rgba(212,168,83,0.15); }
.npc-card.active { background: rgba(212,168,83,0.08); border-color: rgba(212,168,83,0.3); }
.npc-card.friendly { border-left: 3px solid #4ade80; }
.npc-card.hostile { border-left: 3px solid #ef4444; }

.npc-avatar { width: 32px; height: 32px; border-radius: 50%; background: rgba(15,15,35,0.8); border: 1px solid rgba(212,168,83,0.2); display: flex; align-items: center; justify-content: center; flex-shrink: 0; color: rgba(212,168,83,0.6); font-size: 13px; }
.npc-info { flex: 1; min-width: 0; }
.npc-name { font-size: 13px; color: #e0d5c0; font-weight: 500; }
.npc-meta { display: flex; gap: 8px; font-size: 10px; margin-top: 2px; }
.npc-realm { color: rgba(184,168,144,0.5); }
.npc-relation { color: #d4a853; }
.npc-arrow { color: rgba(212,168,83,0.4); font-size: 10px; }

.no-npcs { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; color: rgba(184,168,144,0.25); font-size: 12px; gap: 4px; }
.no-npcs i { font-size: 24px; margin-bottom: 4px; }
.no-npcs p { font-size: 10px; }

/* 详情面板 */
.npc-detail { border-top: 1px solid rgba(212,168,83,0.15); padding: 10px 12px; display: flex; flex-direction: column; gap: 10px; background: rgba(15,15,30,0.5); }
.detail-top { display: flex; align-items: flex-start; gap: 10px; }
.detail-avatar { width: 40px; height: 40px; border-radius: 50%; background: rgba(15,15,35,0.8); border: 2px solid rgba(212,168,83,0.3); display: flex; align-items: center; justify-content: center; font-size: 18px; color: #d4a853; flex-shrink: 0; }
.detail-header { flex: 1; }
.detail-header h4 { font-size: 14px; color: #ffd700; }
.detail-realm { font-size: 10px; color: rgba(184,168,144,0.5); display: block; }
.detail-relation { font-size: 10px; padding: 1px 6px; border-radius: 8px; }
.detail-relation.friendly { color: #4ade80; background: rgba(74,222,128,0.1); }
.detail-relation.hostile { color: #ef4444; background: rgba(239,68,68,0.1); }
.detail-relation.neutral { color: #d4a853; background: rgba(212,168,83,0.1); }
.detail-close { width: 26px; height: 26px; border: 1px solid rgba(255,255,255,0.1); border-radius: 50%; color: rgba(184,168,144,0.4); display: flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; background: transparent; }
.detail-close:hover { color: #fff; border-color: rgba(255,255,255,0.3); }
.detail-desc { font-size: 11px; color: rgba(184,168,144,0.7); line-height: 1.5; }
.npc-identity { display: flex; flex-wrap: wrap; gap: 6px; }
.id-tag { font-size: 10px; padding: 2px 8px; background: rgba(212,168,83,0.06); border: 1px solid rgba(212,168,83,0.15); border-radius: 8px; color: rgba(184,168,144,0.7); display: flex; align-items: center; gap: 4px; }

.npc-vars { display: flex; flex-direction: column; gap: 3px; }
.var-row { display: flex; justify-content: space-between; font-size: 11px; padding: 3px 0; }
.var-label { color: rgba(184,168,144,0.6); }
.var-val { color: #e0d5c0; font-weight: 500; }

.npc-items { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
.section-label { font-size: 10px; color: rgba(184,168,144,0.4); margin-right: 4px; }
.item-tag { font-size: 10px; padding: 1px 6px; background: rgba(212,168,83,0.06); border-radius: 6px; color: rgba(184,168,144,0.5); }

.talk-btn { width: 100%; padding: 8px; background: rgba(212,168,83,0.12); border: 1px solid rgba(212,168,83,0.25); border-radius: 6px; color: #d4a853; font-size: 12px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; transition: all 0.2s; }
.talk-btn:hover { background: rgba(212,168,83,0.2); border-color: #d4a853; }

.slide-up-enter-active, .slide-up-leave-active { transition: all 0.25s ease; }
.slide-up-enter-from, .slide-up-leave-to { opacity: 0; transform: translateY(10px); max-height: 0; }
</style>
