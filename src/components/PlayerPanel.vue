<template>
  <div class="player-panel">
    <!-- 头像 & 名称 -->
    <div class="player-header">
      <div class="avatar-circle clickable" @click="showDetail = true" title="查看角色详情">
        <i class="fas fa-user-astronaut avatar-icon"></i>
        <span class="avatar-hint"><i class="fas fa-magnifying-glass"></i></span>
      </div>
      <div class="player-info">
        <h3 class="player-name">{{ store.player.name }}</h3>
        <span class="player-realm">{{ store.currentRealm?.name }}期 · Lv.{{ store.player.level }}</span>
      </div>
    </div>

    <PlayerDetailModal :visible="showDetail" @close="showDetail = false" />

    <!-- HP / MP -->
    <div class="stats-section">
      <div class="stat-row">
        <div class="stat-label">
          <i class="fas fa-heart" style="color: #ef4444;"></i> HP
        </div>
        <div class="stat-values">{{ store.player.hp }} / {{ store.player.maxHp }}</div>
      </div>
      <div class="stat-bar"><div class="stat-bar-fill hp" :style="{ width: store.hpPercentage + '%' }"></div></div>

      <div class="stat-row">
        <div class="stat-label">
          <i class="fas fa-bolt" style="color: #3b82f6;"></i> MP
        </div>
        <div class="stat-values">{{ store.player.mp }} / {{ store.player.maxMp }}</div>
      </div>
      <div class="stat-bar"><div class="stat-bar-fill mp" :style="{ width: store.mpPercentage + '%' }"></div></div>

      <div class="stat-row">
        <div class="stat-label">
          <i class="fas fa-star" style="color: #22c55e;"></i> EXP
        </div>
        <div class="stat-values">{{ store.player.exp }} / {{ store.player.expToNext }}</div>
      </div>
      <div class="stat-bar"><div class="stat-bar-fill exp" :style="{ width: store.expPercentage + '%' }"></div></div>
    </div>

    <div class="divider"></div>

    <!-- 战斗属性 -->
    <div class="attr-grid">
      <div class="attr-item">
        <span class="attr-label"><i class="fas fa-sword" style="color:#f59e0b;"></i> 攻击</span>
        <span class="attr-value atk">{{ store.player.atk }}</span>
      </div>
      <div class="attr-item">
        <span class="attr-label"><i class="fas fa-shield" style="color:#6366f1;"></i> 防御</span>
        <span class="attr-value def">{{ store.player.def }}</span>
      </div>
      <div class="attr-item">
        <span class="attr-label"><i class="fas fa-wind" style="color:#14b8a6;"></i> 速度</span>
        <span class="attr-value spd">{{ store.player.spd }}</span>
      </div>
    </div>

    <div class="divider"></div>

    <!-- 基础属性 -->
    <div class="attrs-section">
      <div class="section-header">
        <span><i class="fas fa-dumbbell"></i> 基础属性</span>
        <span v-if="store.player.availableAttributePoints > 0" class="attr-badge" @click="showAttrAlloc = !showAttrAlloc">
          <i class="fas fa-gem"></i> {{ store.player.availableAttributePoints }}
        </span>
      </div>
      <div class="attr-list">
        <div class="attr-row" v-for="attr in baseAttrs" :key="attr.key">
          <i :class="'fas ' + attr.icon" :style="{color: attr.color, width:'16px'}"></i>
          <span class="attr-name">{{ attr.label }}</span>
          <span class="attr-val">{{ store.player[attr.key] }}</span>
          <button v-if="showAttrAlloc && store.player.availableAttributePoints > 0" class="attr-plus" @click="store.allocateAttribute(attr.key)">+</button>
        </div>
      </div>
    </div>

    <div class="divider"></div>

    <!-- 信息 -->
    <div class="info-section">
      <div class="info-row">
        <span class="info-label"><i class="fas fa-fire"></i> 灵根</span>
        <span class="info-value spirit-root">{{ spiritRootName }}</span>
      </div>
      <div class="info-row">
        <span class="info-label"><i class="fas fa-torii-gate"></i> 门派</span>
        <span class="info-value">{{ store.player.sectName }}</span>
      </div>
      <div class="info-row">
        <span class="info-label"><i class="fas fa-gem"></i> 灵石</span>
        <span class="info-value gold">{{ store.player.spiritStones }}</span>
      </div>
      <div class="info-row">
        <span class="info-label"><i class="fas fa-coins"></i> 金币</span>
        <span class="info-value">{{ store.player.gold }}</span>
      </div>
    </div>

    <div class="divider"></div>

    <!-- 天赋 -->
    <div class="talents-section">
      <div class="section-header"><i class="fas fa-star"></i> 天赋能力</div>
      <div class="talent-tags">
        <span v-for="tid in store.player.talents" :key="tid" class="talent-tag">{{ getTalentName(tid) }}</span>
        <span v-if="!store.player.talents?.length" class="no-data">暂无天赋</span>
      </div>
    </div>

    <div class="divider"></div>

    <!-- 背包 -->
    <div class="inventory-section">
      <div class="section-header">
        <span><i class="fas fa-backpack"></i> 背包 ({{ store.player.inventory?.length || 0 }})</span>
        <span class="attr-badge" @click="showDetail = true"><i class="fas fa-up-right-and-down-left-from-center"></i></span>
      </div>
      <div class="inv-list">
        <div v-for="(item, idx) in (store.player.inventory || [])" :key="idx" class="inv-item" :title="item.desc || item.name" @click="showDetail = true">
          <i :class="'fas ' + (item.icon || 'fa-circle')" :style="{ color: rarityColor(item.rarity) }"></i>
          <span class="inv-name" :style="{ color: rarityColor(item.rarity) }">{{ item.name }}</span>
          <span v-if="item.count > 1" class="inv-count">x{{ item.count }}</span>
        </div>
        <div v-if="!store.player.inventory?.length" class="no-data">背包空空如也</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useGameStore } from '../stores/gameStore.js'
import { SPIRIT_ROOTS, TALENTS, ITEM_RARITIES } from '../data/worldData.js'
import PlayerDetailModal from './PlayerDetailModal.vue'

const store = useGameStore()
const showAttrAlloc = ref(false)
const showDetail = ref(false)

function rarityColor(r) { return ITEM_RARITIES[r]?.color || ITEM_RARITIES.common.color }

const baseAttrs = [
  { key: 'strength', label: '力量', icon: 'fa-hand-fist', color: '#ef4444' },
  { key: 'agility', label: '敏捷', icon: 'fa-person-running', color: '#22c55e' },
  { key: 'intelligence', label: '智力', icon: 'fa-brain', color: '#3b82f6' },
  { key: 'constitution', label: '体质', icon: 'fa-heart-pulse', color: '#f59e0b' },
  { key: 'spirit', label: '精神', icon: 'fa-feather', color: '#c084fc' },
  { key: 'luck', label: '气运', icon: 'fa-clover', color: '#14b8a6' }
]

const spiritRootName = computed(() => SPIRIT_ROOTS.find(r => r.id === store.player.spiritRoot)?.name || '未知')

function getTalentName(tid) {
  return TALENTS.find(t => t.id === tid)?.name || tid
}
</script>

<style scoped>
.player-panel { padding: 14px; display: flex; flex-direction: column; gap: 10px; }
.player-header { display: flex; align-items: center; gap: 12px; padding-bottom: 12px; border-bottom: 1px solid rgba(212,168,83,0.1); }
.avatar-circle { position: relative; width: 44px; height: 44px; border-radius: 50%; background: linear-gradient(135deg, rgba(212,168,83,0.3), rgba(100,70,20,0.3)); border: 2px solid rgba(212,168,83,0.4); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.avatar-circle.clickable { cursor: pointer; transition: all 0.2s; }
.avatar-circle.clickable:hover { border-color: #ffd700; box-shadow: 0 0 12px rgba(255,215,0,0.4); }
.avatar-hint { position: absolute; bottom: -2px; right: -2px; width: 16px; height: 16px; border-radius: 50%; background: rgba(15,15,35,0.95); border: 1px solid rgba(212,168,83,0.5); display: flex; align-items: center; justify-content: center; font-size: 7px; color: #d4a853; opacity: 0; transition: opacity 0.2s; }
.avatar-circle.clickable:hover .avatar-hint { opacity: 1; }
.avatar-icon { font-size: 20px; color: #ffd700; }
.inv-item { cursor: pointer; }
.player-name { font-size: 15px; color: #e0d5c0; font-weight: 600; }
.player-realm { font-size: 11px; color: rgba(212,168,83,0.7); }
.stats-section { display: flex; flex-direction: column; gap: 6px; }
.stat-row { display: flex; justify-content: space-between; align-items: center; }
.stat-label { font-size: 11px; color: rgba(184,168,144,0.7); display: flex; align-items: center; gap: 6px; }
.stat-values { font-size: 11px; color: #e0d5c0; font-weight: 600; }
.stat-bar { width: 100%; height: 6px; background: rgba(255,255,255,0.05); border-radius: 3px; overflow: hidden; }
.stat-bar-fill { height: 100%; border-radius: 3px; transition: width 0.5s; }
.stat-bar-fill.hp { background: linear-gradient(90deg, #ef4444, #f87171); }
.stat-bar-fill.mp { background: linear-gradient(90deg, #3b82f6, #60a5fa); }
.stat-bar-fill.exp { background: linear-gradient(90deg, #22c55e, #4ade80); }
.divider { height: 1px; background: linear-gradient(90deg, transparent, rgba(212,168,83,0.15), transparent); }
.attr-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; }
.attr-item { text-align: center; padding: 8px 4px; background: rgba(0,0,0,0.2); border-radius: 4px; }
.attr-label { font-size: 11px; color: rgba(184,168,144,0.6); display: flex; align-items: center; justify-content: center; gap: 4px; }
.attr-value { font-size: 16px; font-weight: 700; }
.attr-value.atk { color: #f59e0b; } .attr-value.def { color: #6366f1; } .attr-value.spd { color: #14b8a6; }
.attrs-section { display: flex; flex-direction: column; gap: 6px; }
.section-header { display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: #d4a853; letter-spacing: 1px; gap: 6px; }
.attr-badge { font-size: 11px; color: #ffd700; cursor: pointer; padding: 2px 8px; border: 1px solid rgba(212,168,83,0.3); border-radius: 10px; display: flex; align-items: center; gap: 4px; }
.attr-list { display: flex; flex-direction: column; gap: 3px; }
.attr-row { display: flex; align-items: center; gap: 8px; padding: 3px 6px; font-size: 12px; }
.attr-name { color: rgba(184,168,144,0.7); flex: 1; }
.attr-val { color: #e0d5c0; font-weight: 600; width: 24px; text-align: center; }
.attr-plus { width: 20px; height: 20px; border: 1px solid rgba(212,168,83,0.3); border-radius: 50%; color: #d4a853; font-size: 12px; display: flex; align-items: center; justify-content: center; cursor: pointer; }
.attr-plus:hover { border-color: #d4a853; background: rgba(212,168,83,0.15); }
.info-section { display: flex; flex-direction: column; gap: 4px; }
.info-row { display: flex; justify-content: space-between; align-items: center; font-size: 12px; }
.info-label { color: rgba(184,168,144,0.6); display: flex; align-items: center; gap: 4px; }
.info-value { color: #e0d5c0; font-weight: 500; }
.info-value.gold { color: #ffd700; }
.info-value.spirit-root { color: #d4a853; }
.talent-tags { display: flex; flex-wrap: wrap; gap: 4px; }
.talent-tag { font-size: 10px; padding: 2px 8px; background: rgba(212,168,83,0.1); border: 1px solid rgba(212,168,83,0.2); border-radius: 10px; color: #d4a853; }
.inv-list { display: flex; flex-direction: column; gap: 3px; max-height: 120px; overflow-y: auto; }
.inv-item { display: flex; align-items: center; gap: 8px; padding: 4px 6px; font-size: 11px; border-radius: 4px; }
.inv-item:hover { background: rgba(212,168,83,0.05); }
.inv-item i { color: rgba(212,168,83,0.5); width: 14px; font-size: 10px; text-align: center; }
.inv-name { color: rgba(184,168,144,0.8); flex: 1; }
.inv-count { color: #d4a853; font-size: 10px; }
.no-data { font-size: 11px; color: rgba(184,168,144,0.3); text-align: center; padding: 8px; }
@media (max-width: 480px) { .player-panel { padding: 10px; gap: 8px; } .player-name { font-size: 14px; } .avatar-circle { width: 36px; height: 36px; } }
</style>
