<template>
  <Transition name="modal-fade">
    <div v-if="visible" class="pd-overlay" @click.self="close">
      <div class="pd-modal">
        <!-- 头部 -->
        <div class="pd-header">
          <div class="pd-avatar">
            <i class="fas fa-user-astronaut"></i>
          </div>
          <div class="pd-title">
            <h2>{{ store.player.name }}</h2>
            <span class="pd-sub">{{ store.currentRealm?.name }}期 · Lv.{{ store.player.level }} · {{ raceName }}</span>
          </div>
          <button class="pd-close" @click="close"><i class="fas fa-times"></i></button>
        </div>

        <!-- 标签页 -->
        <div class="pd-tabs">
          <button v-for="t in tabs" :key="t.id" class="pd-tab" :class="{ active: tab === t.id }" @click="tab = t.id">
            <i :class="'fas ' + t.icon"></i> {{ t.label }}
          </button>
        </div>

        <div class="pd-body custom-scroll">
          <!-- 属性 -->
          <div v-if="tab === 'attr'" class="pd-section">
            <div class="pd-bars">
              <div class="pd-bar-item">
                <div class="pd-bar-label"><span><i class="fas fa-heart" style="color:#ef4444"></i> 生命</span><span>{{ store.player.hp }}/{{ store.player.maxHp }}</span></div>
                <div class="pd-bar"><div class="pd-bar-fill hp" :style="{width: store.hpPercentage + '%'}"></div></div>
              </div>
              <div class="pd-bar-item">
                <div class="pd-bar-label"><span><i class="fas fa-bolt" style="color:#3b82f6"></i> 法力</span><span>{{ store.player.mp }}/{{ store.player.maxMp }}</span></div>
                <div class="pd-bar"><div class="pd-bar-fill mp" :style="{width: store.mpPercentage + '%'}"></div></div>
              </div>
              <div class="pd-bar-item">
                <div class="pd-bar-label"><span><i class="fas fa-star" style="color:#22c55e"></i> 经验</span><span>{{ store.player.exp }}/{{ store.player.expToNext }}</span></div>
                <div class="pd-bar"><div class="pd-bar-fill exp" :style="{width: store.expPercentage + '%'}"></div></div>
              </div>
            </div>

            <h4 class="pd-h4">战斗属性</h4>
            <div class="pd-grid">
              <div class="pd-stat"><span>攻击</span><b style="color:#f59e0b">{{ store.player.atk }}</b></div>
              <div class="pd-stat"><span>防御</span><b style="color:#6366f1">{{ store.player.def }}</b></div>
              <div class="pd-stat"><span>速度</span><b style="color:#14b8a6">{{ store.player.spd }}</b></div>
            </div>

            <h4 class="pd-h4">
              基础属性
              <span v-if="store.player.availableAttributePoints > 0" class="pd-points">可分配 {{ store.player.availableAttributePoints }}</span>
            </h4>
            <div class="pd-attr-list">
              <div class="pd-attr-row" v-for="a in baseAttrs" :key="a.key">
                <i :class="'fas ' + a.icon" :style="{color:a.color}"></i>
                <span class="pd-attr-name">{{ a.label }}</span>
                <span class="pd-attr-val">{{ store.player[a.key] }}</span>
                <button v-if="store.player.availableAttributePoints > 0" class="pd-plus" @click="store.allocateAttribute(a.key)">+</button>
              </div>
            </div>

            <h4 class="pd-h4">资源</h4>
            <div class="pd-grid">
              <div class="pd-stat"><span>灵石</span><b style="color:#d4a853">{{ store.player.spiritStones }}</b></div>
              <div class="pd-stat"><span>金币</span><b style="color:#ffd700">{{ store.player.gold }}</b></div>
              <div class="pd-stat"><span>灵根</span><b style="color:#d4a853">{{ spiritRootName }}</b></div>
            </div>
          </div>

          <!-- 背包/物品 -->
          <div v-if="tab === 'items'" class="pd-section">
            <div v-if="inventory.length" class="pd-items">
              <div v-for="(item, idx) in inventory" :key="idx" class="pd-item"
                   :style="{ borderColor: rarityColor(item.rarity) + '55' }"
                   @click="selectedItem = selectedItem === idx ? null : idx">
                <div class="pd-item-icon" :style="{ color: rarityColor(item.rarity) }">
                  <i :class="'fas ' + (item.icon || 'fa-circle')"></i>
                </div>
                <div class="pd-item-info">
                  <div class="pd-item-name" :style="{ color: rarityColor(item.rarity) }">
                    {{ item.name }}
                    <span v-if="item.count > 1" class="pd-item-count">x{{ item.count }}</span>
                  </div>
                  <div class="pd-item-tags">
                    <span class="pd-tag" :style="{ color: rarityColor(item.rarity), borderColor: rarityColor(item.rarity)+'44' }">{{ rarityLabel(item.rarity) }}</span>
                    <span class="pd-tag">{{ typeLabel(item.type) }}</span>
                  </div>
                  <Transition name="expand">
                    <div v-if="selectedItem === idx" class="pd-item-detail">
                      <p v-if="item.desc" class="pd-item-desc">{{ item.desc }}</p>
                      <p v-if="item.effect" class="pd-item-effect"><i class="fas fa-wand-magic-sparkles"></i> {{ item.effect }}</p>
                      <p v-if="item.value" class="pd-item-value"><i class="fas fa-gem"></i> 价值 {{ item.value }} 灵石</p>
                    </div>
                  </Transition>
                </div>
              </div>
            </div>
            <div v-else class="pd-empty"><i class="fas fa-box-open"></i><span>背包空空如也</span></div>
          </div>

          <!-- 天赋 -->
          <div v-if="tab === 'talent'" class="pd-section">
            <div v-if="store.player.talents?.length" class="pd-talents">
              <div v-for="tid in store.player.talents" :key="tid" class="pd-talent">
                <i class="fas fa-star"></i>
                <div>
                  <div class="pd-talent-name">{{ talentInfo(tid).name }}</div>
                  <div class="pd-talent-desc">{{ talentInfo(tid).desc }}</div>
                </div>
              </div>
            </div>
            <div v-else class="pd-empty"><i class="fas fa-star"></i><span>暂无天赋</span></div>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useGameStore } from '../stores/gameStore.js'
import { SPIRIT_ROOTS, TALENTS, RACES, ITEM_RARITIES, ITEM_TYPES } from '../data/worldData.js'

const props = defineProps({ visible: { type: Boolean, default: false } })
const emit = defineEmits(['close'])

const store = useGameStore()
const tab = ref('attr')
const selectedItem = ref(null)

const tabs = [
  { id: 'attr', label: '属性', icon: 'fa-chart-simple' },
  { id: 'items', label: '背包', icon: 'fa-backpack' },
  { id: 'talent', label: '天赋', icon: 'fa-star' }
]

const baseAttrs = [
  { key: 'strength', label: '力量', icon: 'fa-hand-fist', color: '#ef4444' },
  { key: 'agility', label: '敏捷', icon: 'fa-person-running', color: '#22c55e' },
  { key: 'intelligence', label: '智力', icon: 'fa-brain', color: '#3b82f6' },
  { key: 'constitution', label: '体质', icon: 'fa-heart-pulse', color: '#f59e0b' },
  { key: 'spirit', label: '精神', icon: 'fa-feather', color: '#c084fc' },
  { key: 'luck', label: '气运', icon: 'fa-clover', color: '#14b8a6' }
]

const inventory = computed(() => store.player.inventory || [])
const spiritRootName = computed(() => SPIRIT_ROOTS.find(r => r.id === store.player.spiritRoot)?.name || '未知')
const raceName = computed(() => RACES.find(r => r.id === store.player.race)?.name || '凡人')

function rarityColor(r) { return ITEM_RARITIES[r]?.color || ITEM_RARITIES.common.color }
function rarityLabel(r) { return ITEM_RARITIES[r]?.label || '凡品' }
function typeLabel(t) { return ITEM_TYPES[t]?.label || '杂物' }
function talentInfo(tid) {
  const t = TALENTS.find(x => x.id === tid)
  return { name: t?.name || tid, desc: t?.desc || '' }
}

function close() { emit('close') }
</script>

<style scoped>
.pd-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 1100; }
.pd-modal { width: 92%; max-width: 480px; max-height: 85vh; background: rgba(15,15,35,0.98); border: 1px solid rgba(212,168,83,0.3); border-radius: 12px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 20px 60px rgba(0,0,0,0.5); }

.pd-header { display: flex; align-items: center; gap: 12px; padding: 16px; border-bottom: 1px solid rgba(212,168,83,0.15); }
.pd-avatar { width: 52px; height: 52px; border-radius: 50%; background: linear-gradient(135deg, rgba(212,168,83,0.3), rgba(100,70,20,0.3)); border: 2px solid rgba(212,168,83,0.4); display: flex; align-items: center; justify-content: center; font-size: 24px; color: #ffd700; flex-shrink: 0; }
.pd-title { flex: 1; }
.pd-title h2 { font-size: 18px; color: #ffd700; }
.pd-sub { font-size: 12px; color: rgba(212,168,83,0.7); }
.pd-close { width: 30px; height: 30px; border: 1px solid rgba(255,255,255,0.1); border-radius: 50%; color: rgba(184,168,144,0.5); background: transparent; cursor: pointer; display: flex; align-items: center; justify-content: center; }
.pd-close:hover { color: #fff; border-color: rgba(255,255,255,0.3); }

.pd-tabs { display: flex; gap: 4px; padding: 8px 12px; border-bottom: 1px solid rgba(212,168,83,0.1); }
.pd-tab { flex: 1; padding: 8px; background: none; border: none; color: rgba(184,168,144,0.5); font-size: 13px; cursor: pointer; border-radius: 6px; display: flex; align-items: center; justify-content: center; gap: 6px; transition: all 0.2s; }
.pd-tab:hover { color: #d4a853; }
.pd-tab.active { color: #ffd700; background: rgba(212,168,83,0.1); }

.pd-body { flex: 1; overflow-y: auto; padding: 16px; }
.custom-scroll::-webkit-scrollbar { width: 4px; }
.custom-scroll::-webkit-scrollbar-thumb { background: rgba(212,168,83,0.2); border-radius: 2px; }

.pd-bars { display: flex; flex-direction: column; gap: 10px; }
.pd-bar-item { display: flex; flex-direction: column; gap: 4px; }
.pd-bar-label { display: flex; justify-content: space-between; font-size: 12px; color: rgba(184,168,144,0.8); }
.pd-bar { height: 8px; background: rgba(255,255,255,0.05); border-radius: 4px; overflow: hidden; }
.pd-bar-fill { height: 100%; border-radius: 4px; transition: width 0.5s; }
.pd-bar-fill.hp { background: linear-gradient(90deg,#ef4444,#f87171); }
.pd-bar-fill.mp { background: linear-gradient(90deg,#3b82f6,#60a5fa); }
.pd-bar-fill.exp { background: linear-gradient(90deg,#22c55e,#4ade80); }

.pd-h4 { font-size: 13px; color: #d4a853; margin: 16px 0 8px; display: flex; align-items: center; gap: 8px; }
.pd-points { font-size: 10px; color: #ffd700; padding: 1px 8px; border: 1px solid rgba(212,168,83,0.3); border-radius: 10px; }
.pd-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.pd-stat { text-align: center; padding: 10px 4px; background: rgba(0,0,0,0.2); border-radius: 6px; display: flex; flex-direction: column; gap: 4px; }
.pd-stat span { font-size: 11px; color: rgba(184,168,144,0.6); }
.pd-stat b { font-size: 16px; }

.pd-attr-list { display: flex; flex-direction: column; gap: 4px; }
.pd-attr-row { display: flex; align-items: center; gap: 10px; padding: 6px 10px; background: rgba(0,0,0,0.15); border-radius: 6px; font-size: 13px; }
.pd-attr-row i { width: 16px; }
.pd-attr-name { flex: 1; color: rgba(184,168,144,0.8); }
.pd-attr-val { color: #e0d5c0; font-weight: 600; }
.pd-plus { width: 22px; height: 22px; border: 1px solid rgba(212,168,83,0.3); border-radius: 50%; background: transparent; color: #d4a853; cursor: pointer; }
.pd-plus:hover { background: rgba(212,168,83,0.15); border-color: #d4a853; }

.pd-items { display: flex; flex-direction: column; gap: 6px; }
.pd-item { display: flex; gap: 10px; padding: 10px; background: rgba(0,0,0,0.2); border: 1px solid; border-radius: 8px; cursor: pointer; transition: all 0.2s; }
.pd-item:hover { background: rgba(0,0,0,0.3); }
.pd-item-icon { width: 36px; height: 36px; border-radius: 6px; background: rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; font-size: 16px; flex-shrink: 0; }
.pd-item-info { flex: 1; min-width: 0; }
.pd-item-name { font-size: 14px; font-weight: 600; }
.pd-item-count { font-size: 11px; color: rgba(184,168,144,0.6); margin-left: 6px; }
.pd-item-tags { display: flex; gap: 6px; margin-top: 4px; }
.pd-tag { font-size: 10px; padding: 1px 8px; border: 1px solid rgba(184,168,144,0.2); border-radius: 8px; color: rgba(184,168,144,0.6); }
.pd-item-detail { margin-top: 8px; padding-top: 8px; border-top: 1px solid rgba(212,168,83,0.1); display: flex; flex-direction: column; gap: 4px; }
.pd-item-desc { font-size: 11px; color: rgba(184,168,144,0.7); line-height: 1.5; }
.pd-item-effect { font-size: 11px; color: #4ade80; }
.pd-item-value { font-size: 11px; color: #d4a853; }

.pd-talents { display: flex; flex-direction: column; gap: 8px; }
.pd-talent { display: flex; gap: 10px; padding: 10px; background: rgba(212,168,83,0.06); border: 1px solid rgba(212,168,83,0.15); border-radius: 8px; }
.pd-talent > i { color: #ffd700; font-size: 14px; margin-top: 2px; }
.pd-talent-name { font-size: 13px; color: #d4a853; font-weight: 600; }
.pd-talent-desc { font-size: 11px; color: rgba(184,168,144,0.6); margin-top: 2px; line-height: 1.4; }

.pd-empty { text-align: center; padding: 40px; color: rgba(184,168,144,0.3); }
.pd-empty i { font-size: 32px; display: block; margin-bottom: 10px; }
.pd-empty span { font-size: 12px; }

.modal-fade-enter-active, .modal-fade-leave-active { transition: opacity 0.25s ease; }
.modal-fade-enter-from, .modal-fade-leave-to { opacity: 0; }
.modal-fade-enter-active .pd-modal { transition: transform 0.25s ease; }
.modal-fade-enter-from .pd-modal { transform: scale(0.95); }
.expand-enter-active, .expand-leave-active { transition: all 0.2s ease; overflow: hidden; }
.expand-enter-from, .expand-leave-to { opacity: 0; max-height: 0; }

@media (max-width: 480px) {
  .pd-modal { width: 100%; max-width: 100%; max-height: 100vh; border-radius: 0; }
}
</style>
