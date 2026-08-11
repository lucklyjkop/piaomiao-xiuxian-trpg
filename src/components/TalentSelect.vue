<template>
  <div class="selection-screen">
    <div class="bg-stars">
      <div v-for="i in 50" :key="i" class="star-dot" :style="getStarStyle(i)"></div>
    </div>

    <div class="content-wrapper fade-in">
      <div class="header">
        <div class="step-indicator">
          <span class="step done"><i class="fas fa-check"></i></span><span class="step-line done"></span>
          <span class="step done"><i class="fas fa-check"></i></span><span class="step-line done"></span>
          <span class="step active">3</span><span class="step-line"></span>
          <span class="step">4</span>
        </div>
        <h2 class="title">
          <span class="title-cn">选择天赋与灵根</span>
          <span class="title-en">TALENTS & SPIRIT ROOT</span>
        </h2>
        <p class="desc">
          剩余天赋点: <span class="points">{{ remainingPoints }}</span>
        </p>
      </div>

      <div class="main-layout">
        <!-- 左侧：灵根选择 -->
        <div class="panel spirit-panel">
          <h3 class="panel-title"><i class="fas fa-fire"></i> 灵根选择</h3>
          <div class="spirit-grid">
            <div
              v-for="root in spiritRoots"
              :key="root.id"
              class="spirit-item"
              :class="{ selected: selectedRoot === root.id }"
              @click="selectedRoot = root.id"
            >
              <i :class="'fas ' + root.icon" :style="{ color: root.color }"></i>
              <span class="root-name">{{ root.name }}</span>
            </div>
          </div>
          <div v-if="selectedRoot" class="root-detail">
            <p>{{ selectedRootDetail?.desc }}</p>
          </div>
        </div>

        <!-- 右侧：天赋选择 -->
        <div class="panel talent-panel">
          <h3 class="panel-title"><i class="fas fa-star"></i> 天赋选择 (可多选)</h3>
          <div class="talent-list custom-scroll">
            <div
              v-for="t in talents"
              :key="t.id"
              class="talent-item"
              :class="{
                selected: selectedTalents.includes(t.id),
                disabled: !selectedTalents.includes(t.id) && remainingPoints < t.cost
              }"
              @click="toggleTalent(t)"
            >
              <div class="talent-header">
                <span class="talent-name">{{ t.name }}</span>
                <span class="talent-cost">{{ t.cost }}点</span>
              </div>
              <p class="talent-desc">{{ t.desc }}</p>
            </div>
          </div>
        </div>
      </div>

      <div class="action-bar">
        <button class="btn-back" @click="$emit('back')">
          <i class="fas fa-arrow-left"></i> 返回
        </button>
        <button class="btn-confirm" :disabled="!selectedRoot" @click="confirm">
          <span>确认选择</span>
          <i class="fas fa-arrow-right"></i>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { TALENTS, SPIRIT_ROOTS } from '../data/worldData.js'

const props = defineProps({
  availablePoints: { type: Number, default: 10 }
})

const emit = defineEmits(['confirm', 'back'])

const talents = TALENTS
const spiritRoots = SPIRIT_ROOTS
const selectedRoot = ref('gold')
const selectedTalents = ref([])

const remainingPoints = computed(() => {
  const spent = selectedTalents.value.reduce((sum, tid) => {
    const t = talents.find(t => t.id === tid)
    return sum + (t?.cost || 0)
  }, 0)
  return props.availablePoints - spent
})

const selectedRootDetail = computed(() => {
  return spiritRoots.find(r => r.id === selectedRoot.value)
})

function toggleTalent(talent) {
  const idx = selectedTalents.value.indexOf(talent.id)
  if (idx >= 0) {
    selectedTalents.value.splice(idx, 1)
  } else {
    if (remainingPoints.value >= talent.cost) {
      selectedTalents.value.push(talent.id)
    }
  }
}

function confirm() {
  emit('confirm', {
    spiritRoot: selectedRoot.value,
    talents: selectedTalents.value
  })
}

function getStarStyle(i) {
  return {
    left: Math.random() * 100 + '%',
    top: Math.random() * 100 + '%',
    animationDelay: Math.random() * 4 + 's'
  }
}
</script>

<style scoped>
.selection-screen {
  width: 100%; height: 100%;
  background: radial-gradient(ellipse at center, #0d0d2b 0%, #060615 100%);
  display: flex; align-items: center; justify-content: center;
  position: relative; overflow: auto;
}

.bg-stars { position: absolute; inset: 0; pointer-events: none; }
.star-dot {
  position: absolute; width: 2px; height: 2px;
  background: #fff; border-radius: 50%;
  animation: twinkle 3s ease-in-out infinite;
}
@keyframes twinkle {
  0%, 100% { opacity: 0.2; } 50% { opacity: 0.7; }
}

.content-wrapper {
  position: relative; z-index: 1;
  width: 90%; max-width: 1000px;
  display: flex; flex-direction: column; align-items: center; gap: 20px;
  padding: 30px 0;
}

.header { text-align: center; }
.step-indicator { display: flex; align-items: center; justify-content: center; gap: 0; margin-bottom: 16px; }
.step {
  width: 30px; height: 30px; border-radius: 50%;
  border: 1px solid rgba(212,168,83,0.3);
  display: flex; align-items: center; justify-content: center;
  font-size: 12px; color: rgba(212,168,83,0.4);
}
.step.active { border-color: #d4a853; color: #d4a853; box-shadow: 0 0 10px rgba(212,168,83,0.3); background: rgba(212,168,83,0.1); }
.step.done { border-color: #22c55e; color: #22c55e; background: rgba(34,197,94,0.1); }
.step-line { width: 40px; height: 1px; background: rgba(212,168,83,0.2); }
.step-line.done { background: rgba(34,197,94,0.3); }

.title-cn { font-size: 28px; font-weight: 700; color: #e0d5c0; letter-spacing: 6px; display: block; }
.title-en { font-size: 11px; color: rgba(212,168,83,0.4); letter-spacing: 4px; display: block; margin-top: 4px; }
.desc { color: rgba(184,168,144,0.5); font-size: 14px; margin-top: 8px; }
.points { color: #ffd700; font-size: 22px; font-weight: 700; }

.main-layout { display: flex; gap: 20px; width: 100%; }

.panel {
  background: rgba(15,15,35,0.8);
  border: 1px solid rgba(212,168,83,0.2);
  border-radius: 8px; padding: 20px;
}
.spirit-panel { width: 280px; flex-shrink: 0; }
.talent-panel { flex: 1; }

.panel-title {
  font-size: 16px; color: #d4a853;
  letter-spacing: 2px; margin-bottom: 16px;
  display: flex; align-items: center; gap: 8px;
  padding-bottom: 10px; border-bottom: 1px solid rgba(212,168,83,0.15);
}

.spirit-grid {
  display: grid; grid-template-columns: 1fr 1fr; gap: 8px;
}
.spirit-item {
  padding: 12px 8px; border: 1px solid rgba(212,168,83,0.15);
  border-radius: 6px; text-align: center; cursor: pointer;
  transition: all 0.3s; display: flex; flex-direction: column;
  align-items: center; gap: 6px;
}
.spirit-item:hover { border-color: rgba(212,168,83,0.4); }
.spirit-item.selected { border-color: #d4a853; box-shadow: 0 0 15px rgba(212,168,83,0.2); background: rgba(212,168,83,0.08); }
.spirit-item i { font-size: 24px; }
.root-name { font-size: 12px; color: #e0d5c0; }
.root-detail { margin-top: 12px; padding: 10px; background: rgba(0,0,0,0.2); border-radius: 4px; }
.root-detail p { font-size: 11px; color: rgba(184,168,144,0.7); line-height: 1.5; }

.talent-list {
  display: flex; flex-direction: column; gap: 6px;
  max-height: 400px; overflow-y: auto; padding-right: 4px;
}
.custom-scroll::-webkit-scrollbar { width: 4px; }
.custom-scroll::-webkit-scrollbar-thumb { background: rgba(212,168,83,0.3); border-radius: 2px; }

.talent-item {
  padding: 12px 14px;
  border: 1px solid rgba(212,168,83,0.12);
  border-radius: 6px; cursor: pointer;
  transition: all 0.3s;
}
.talent-item:hover:not(.disabled) { border-color: rgba(212,168,83,0.4); }
.talent-item.selected { border-color: #d4a853; background: rgba(212,168,83,0.08); }
.talent-item.disabled { opacity: 0.35; cursor: not-allowed; }

.talent-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
.talent-name { font-size: 14px; color: #e0d5c0; font-weight: 500; }
.talent-cost {
  font-size: 11px; color: #ffd700; font-weight: 600;
  padding: 2px 8px; border: 1px solid rgba(212,168,83,0.3);
  border-radius: 10px;
}
.talent-desc { font-size: 11px; color: rgba(184,168,144,0.6); }

.action-bar { display: flex; gap: 20px; align-items: center; }
.btn-back {
  padding: 10px 24px; background: transparent;
  border: 1px solid rgba(255,255,255,0.15); border-radius: 4px;
  color: rgba(184,168,144,0.6); font-size: 14px; cursor: pointer;
}
.btn-back:hover { border-color: rgba(255,255,255,0.3); color: #e0d5c0; }
.btn-confirm {
  padding: 12px 40px;
  background: linear-gradient(135deg, rgba(180,130,50,0.3), rgba(100,70,20,0.3));
  border: 1px solid rgba(212,168,83,0.5); border-radius: 4px;
  color: #ffd700; font-size: 16px; letter-spacing: 3px;
  cursor: pointer; display: flex; align-items: center; gap: 10px;
}
.btn-confirm:hover:not(:disabled) { border-color: #d4a853; box-shadow: 0 0 20px rgba(212,168,83,0.2); transform: translateY(-2px); }
@media (max-width: 768px) { .main-layout { flex-direction: column; } .spirit-panel { width: 100%; flex-shrink: 1; } .talent-list { max-height: 250px; } .title-cn { font-size: 22px; } }
@media (max-width: 480px) { .spirit-grid { grid-template-columns: 1fr 1fr 1fr; } .title-cn { font-size: 18px; } .action-bar { flex-direction: column; width: 100%; } .btn-confirm, .btn-back { width: 100%; justify-content: center; } }
</style>
