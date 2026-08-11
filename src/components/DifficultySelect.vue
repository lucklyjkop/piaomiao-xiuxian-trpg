<template>
  <div class="selection-screen">
    <div class="bg-stars">
      <div v-for="i in 50" :key="i" class="star-dot" :style="getStarStyle(i)"></div>
    </div>

    <div class="content-wrapper fade-in">
      <!-- 标题 -->
      <div class="header">
        <div class="step-indicator">
          <span class="step active">1</span>
          <span class="step-line"></span>
          <span class="step">2</span>
          <span class="step-line"></span>
          <span class="step">3</span>
          <span class="step-line"></span>
          <span class="step">4</span>
        </div>
        <h2 class="title">
          <span class="title-cn">选择修仙难度</span>
          <span class="title-en">SELECT DIFFICULTY</span>
        </h2>
        <p class="desc">不同的起点，不同的命运。选择你的修仙之路。</p>
      </div>

      <!-- 难度卡片 -->
      <div class="cards-row">
        <div
          v-for="d in difficulties"
          :key="d.id"
          class="diff-card"
          :class="{ selected: selected === d.id }"
          @click="selected = d.id"
        >
          <div class="card-glow"></div>
          <div class="card-frame">
            <span class="cf tl"></span><span class="cf tr"></span>
            <span class="cf bl"></span><span class="cf br"></span>
          </div>
          <div class="card-icon">
            <i :class="'fas ' + d.icon"></i>
          </div>
          <h3 class="card-title">{{ d.name }}</h3>
          <p class="card-desc">{{ d.desc }}</p>
          <div class="card-stats">
            <div class="stat-row">
              <span>天赋点数</span>
              <span class="val">{{ d.talentPoints }}</span>
            </div>
            <div class="stat-row">
              <span>属性点数</span>
              <span class="val">{{ d.attributePoints }}</span>
            </div>
            <div class="stat-row">
              <span>初始灵石</span>
              <span class="val">{{ d.spiritStones }}</span>
            </div>
            <div class="stat-row">
              <span>经验倍率</span>
              <span class="val">×{{ d.expMultiplier }}</span>
            </div>
            <div class="stat-row">
              <span>生命倍率</span>
              <span class="val">×{{ d.hpMultiplier }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 确认按钮 -->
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
import { DIFFICULTIES } from '../data/worldData.js'

const emit = defineEmits(['confirm', 'back'])
const difficulties = DIFFICULTIES
const selected = ref(null)

function confirm() {
  if (selected.value) {
    const diff = difficulties.find(d => d.id === selected.value)
    emit('confirm', diff)
  }
}

function getStarStyle(i) {
  return {
    left: Math.random() * 100 + '%',
    top: Math.random() * 100 + '%',
    animationDelay: Math.random() * 4 + 's',
    opacity: Math.random() * 0.3 + 0.1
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
  overflow: hidden;
}

.bg-stars {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.star-dot {
  position: absolute;
  width: 2px;
  height: 2px;
  background: #fff;
  border-radius: 50%;
  animation: twinkle 3s ease-in-out infinite;
}

@keyframes twinkle {
  0%, 100% { opacity: 0.2; }
  50% { opacity: 0.7; }
}

.content-wrapper {
  position: relative;
  z-index: 1;
  width: 90%;
  max-width: 1100px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 30px;
}

/* 步骤指示器 */
.header {
  text-align: center;
}

.step-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0;
  margin-bottom: 16px;
}

.step {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: 1px solid rgba(212, 168, 83, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: rgba(212, 168, 83, 0.4);
}

.step.active {
  border-color: #d4a853;
  color: #d4a853;
  box-shadow: 0 0 10px rgba(212, 168, 83, 0.3);
  background: rgba(212, 168, 83, 0.1);
}

.step-line {
  width: 40px;
  height: 1px;
  background: rgba(212, 168, 83, 0.2);
}

.title-cn {
  font-size: 28px;
  font-weight: 700;
  color: #e0d5c0;
  letter-spacing: 6px;
  display: block;
}

.title-en {
  font-size: 11px;
  color: rgba(212, 168, 83, 0.4);
  letter-spacing: 4px;
  display: block;
  margin-top: 4px;
}

.desc {
  color: rgba(184, 168, 144, 0.5);
  font-size: 13px;
  margin-top: 8px;
}

/* 卡片 */
.cards-row {
  display: flex;
  gap: 20px;
  width: 100%;
  justify-content: center;
  flex-wrap: wrap;
}

.diff-card {
  flex: 1;
  min-width: 250px;
  max-width: 330px;
  padding: 28px 20px;
  background: rgba(15, 15, 35, 0.8);
  border: 1px solid rgba(212, 168, 83, 0.2);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  text-align: center;
}

.diff-card:hover {
  border-color: rgba(212, 168, 83, 0.4);
  transform: translateY(-4px);
}

.diff-card.selected {
  border-color: #d4a853;
  box-shadow: 0 0 30px rgba(212, 168, 83, 0.15);
  background: rgba(25, 20, 40, 0.9);
}

.card-glow {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at center, rgba(212, 168, 83, 0.05) 0%, transparent 70%);
  opacity: 0;
  transition: opacity 0.3s;
}

.diff-card.selected .card-glow { opacity: 1; }

.card-frame { position: absolute; inset: 0; pointer-events: none; }
.cf { position: absolute; width: 10px; height: 10px; border-color: rgba(212, 168, 83, 0.3); border-style: solid; }
.cf.tl { top: 3px; left: 3px; border-width: 1px 0 0 1px; }
.cf.tr { top: 3px; right: 3px; border-width: 1px 1px 0 0; }
.cf.bl { bottom: 3px; left: 3px; border-width: 0 0 1px 1px; }
.cf.br { bottom: 3px; right: 3px; border-width: 0 1px 1px 0; }

.card-icon {
  font-size: 36px;
  color: #d4a853;
  margin-bottom: 12px;
}

.card-title {
  font-size: 20px;
  color: #ffd700;
  letter-spacing: 3px;
  margin-bottom: 8px;
}

.card-desc {
  font-size: 12px;
  color: rgba(184, 168, 144, 0.7);
  line-height: 1.6;
  margin-bottom: 16px;
  min-height: 55px;
}

.card-stats {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 12px;
  border-top: 1px solid rgba(212, 168, 83, 0.15);
}

.stat-row {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: rgba(184, 168, 144, 0.7);
}

.stat-row .val {
  color: #d4a853;
  font-weight: 600;
}

/* 操作栏 */
.action-bar {
  display: flex;
  gap: 20px;
  align-items: center;
}

.btn-back {
  padding: 10px 24px;
  background: transparent;
  border: 1px solid rgba(255,255,255,0.15);
  border-radius: 4px;
  color: rgba(184, 168, 144, 0.6);
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-back:hover {
  border-color: rgba(255,255,255,0.3);
  color: #e0d5c0;
}

.btn-confirm {
  padding: 12px 40px;
  background: linear-gradient(135deg, rgba(180, 130, 50, 0.3), rgba(100, 70, 20, 0.3));
  border: 1px solid rgba(212, 168, 83, 0.5);
  border-radius: 4px;
  color: #ffd700;
  font-size: 16px;
  letter-spacing: 3px;
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  gap: 10px;
}

.btn-confirm:hover:not(:disabled) {
  border-color: #d4a853;
  box-shadow: 0 0 20px rgba(212, 168, 83, 0.2);
  transform: translateY(-2px);
}
@media (max-width: 768px) { .cards-row { flex-direction: column; align-items: center; } .diff-card { max-width: 100%; min-width: auto; width: 100%; } .title-cn { font-size: 22px; letter-spacing: 4px; } }
@media (max-width: 480px) { .title-cn { font-size: 18px; } .action-bar { flex-direction: column; width: 100%; } .btn-confirm, .btn-back { width: 100%; justify-content: center; } }
</style>

@media (max-width: 768px) {
  .cards-row { flex-direction: column; align-items: center; }
  .diff-card { max-width: 100%; min-width: auto; width: 100%; }
  .title-cn { font-size: 22px; letter-spacing: 4px; }
}
