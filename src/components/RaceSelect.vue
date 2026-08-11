<template>
  <div class="selection-screen">
    <div class="bg-stars">
      <div v-for="i in 50" :key="i" class="star-dot" :style="getStarStyle(i)"></div>
    </div>

    <div class="content-wrapper fade-in">
      <div class="header">
        <div class="step-indicator">
          <span class="step done"><i class="fas fa-check"></i></span>
          <span class="step-line done"></span>
          <span class="step active">2</span>
          <span class="step-line"></span>
          <span class="step">3</span>
          <span class="step-line"></span>
          <span class="step">4</span>
        </div>
        <h2 class="title">
          <span class="title-cn">选择出身背景</span>
          <span class="title-en">CHOOSE ORIGIN</span>
        </h2>
        <p class="desc">你的出身决定了初始资源和可分配点数。</p>
      </div>

      <div class="cards-grid">
        <div
          v-for="r in races"
          :key="r.id"
          class="race-card"
          :class="{ selected: selected === r.id }"
          @click="selected = r.id"
        >
          <div class="card-frame">
            <span class="cf tl"></span><span class="cf tr"></span>
            <span class="cf bl"></span><span class="cf br"></span>
          </div>
          <div class="card-icon"><i :class="'fas ' + r.icon"></i></div>
          <h3 class="card-title">{{ r.name }}</h3>
          <p class="card-desc">{{ r.desc }}</p>
          <div class="card-bonus">
            <div class="bonus-row">
              <i class="fas fa-coins"></i>
              <span>金币: {{ r.bonuses.gold }}</span>
            </div>
            <div class="bonus-row">
              <i class="fas fa-gem"></i>
              <span>灵石: {{ r.bonuses.spiritStones }}</span>
            </div>
            <div class="bonus-row">
              <i class="fas fa-shield-halved"></i>
              <span>{{ r.bonuses.talisman }}</span>
            </div>
            <div class="bonus-row highlight">
              <i class="fas fa-star"></i>
              <span>天赋点: {{ r.talentPoints }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="action-bar">
        <button class="btn-back" @click="$emit('back')">
          <i class="fas fa-arrow-left"></i> 返回
        </button>
        <button class="btn-confirm" :disabled="!selected" @click="confirm">
          <span>确认选择</span>
          <i class="fas fa-arrow-right"></i>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { RACES } from '../data/worldData.js'

const emit = defineEmits(['confirm', 'back'])
const races = RACES
const selected = ref(null)

function confirm() {
  if (selected.value) {
    emit('confirm', races.find(r => r.id === selected.value))
  }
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
  width: 100%;
  height: 100%;
  background: radial-gradient(ellipse at center, #0d0d2b 0%, #060615 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: auto;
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
  width: 90%; max-width: 1100px;
  display: flex; flex-direction: column; align-items: center; gap: 25px;
  padding: 30px 0;
}

.header { text-align: center; }
.step-indicator { display: flex; align-items: center; justify-content: center; gap: 0; margin-bottom: 16px; }
.step {
  width: 30px; height: 30px; border-radius: 50%;
  border: 1px solid rgba(212, 168, 83, 0.3);
  display: flex; align-items: center; justify-content: center;
  font-size: 12px; color: rgba(212, 168, 83, 0.4);
}
.step.active { border-color: #d4a853; color: #d4a853; box-shadow: 0 0 10px rgba(212,168,83,0.3); background: rgba(212,168,83,0.1); }
.step.done { border-color: #22c55e; color: #22c55e; background: rgba(34,197,94,0.1); }
.step-line { width: 40px; height: 1px; background: rgba(212,168,83,0.2); }
.step-line.done { background: rgba(34,197,94,0.3); }

.title-cn { font-size: 28px; font-weight: 700; color: #e0d5c0; letter-spacing: 6px; display: block; }
.title-en { font-size: 11px; color: rgba(212,168,83,0.4); letter-spacing: 4px; display: block; margin-top: 4px; }
.desc { color: rgba(184,168,144,0.5); font-size: 13px; margin-top: 8px; }

.cards-grid {
  display: flex; gap: 16px; width: 100%;
  justify-content: center; flex-wrap: wrap;
}

.race-card {
  flex: 1; min-width: 180px; max-width: 200px;
  padding: 24px 16px;
  background: rgba(15,15,35,0.8);
  border: 1px solid rgba(212,168,83,0.2);
  border-radius: 8px; cursor: pointer;
  transition: all 0.3s ease; position: relative; text-align: center;
}
.race-card:hover { border-color: rgba(212,168,83,0.4); transform: translateY(-4px); }
.race-card.selected { border-color: #d4a853; box-shadow: 0 0 30px rgba(212,168,83,0.15); background: rgba(25,20,40,0.9); }

.card-frame { position: absolute; inset: 0; pointer-events: none; }
.cf { position: absolute; width: 10px; height: 10px; border-color: rgba(212,168,83,0.3); border-style: solid; }
.cf.tl { top: 3px; left: 3px; border-width: 1px 0 0 1px; }
.cf.tr { top: 3px; right: 3px; border-width: 1px 1px 0 0; }
.cf.bl { bottom: 3px; left: 3px; border-width: 0 0 1px 1px; }
.cf.br { bottom: 3px; right: 3px; border-width: 0 1px 1px 0; }

.card-icon { font-size: 32px; color: #d4a853; margin-bottom: 10px; }
.card-title { font-size: 17px; color: #ffd700; letter-spacing: 2px; margin-bottom: 6px; }
.card-desc { font-size: 11px; color: rgba(184,168,144,0.7); line-height: 1.5; margin-bottom: 12px; min-height: 48px; }

.card-bonus {
  display: flex; flex-direction: column; gap: 4px;
  padding-top: 10px; border-top: 1px solid rgba(212,168,83,0.15);
  font-size: 11px;
}
.bonus-row { display: flex; align-items: center; gap: 6px; color: rgba(184,168,144,0.6); }
.bonus-row i { width: 14px; color: rgba(212,168,83,0.5); font-size: 10px; }
.bonus-row.highlight { color: #ffd700; }
.bonus-row.highlight i { color: #ffd700; }

.action-bar { display: flex; gap: 20px; align-items: center; }
.btn-back {
  padding: 10px 24px; background: transparent;
  border: 1px solid rgba(255,255,255,0.15); border-radius: 4px;
  color: rgba(184,168,144,0.6); font-size: 14px; cursor: pointer; transition: all 0.3s;
}
.btn-back:hover { border-color: rgba(255,255,255,0.3); color: #e0d5c0; }
.btn-confirm {
  padding: 12px 40px;
  background: linear-gradient(135deg, rgba(180,130,50,0.3), rgba(100,70,20,0.3));
  border: 1px solid rgba(212,168,83,0.5); border-radius: 4px;
  color: #ffd700; font-size: 16px; letter-spacing: 3px; cursor: pointer;
  transition: all 0.3s; display: flex; align-items: center; gap: 10px;
}
.btn-confirm:hover:not(:disabled) { border-color: #d4a853; box-shadow: 0 0 20px rgba(212,168,83,0.2); transform: translateY(-2px); }
@media (max-width: 768px) { .cards-grid { flex-direction: column; align-items: center; } .race-card { max-width: 100%; min-width: auto; width: 100%; } .title-cn { font-size: 22px; } }
@media (max-width: 480px) { .title-cn { font-size: 18px; } .action-bar { flex-direction: column; width: 100%; } .btn-confirm, .btn-back { width: 100%; justify-content: center; } }
</style>
