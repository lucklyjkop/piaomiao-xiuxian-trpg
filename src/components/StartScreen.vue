<template>
  <div class="start-screen">
    <!-- 背景图片 - 缥缈修仙录 Steam 官方图 -->
    <div class="bg-image-layer">
      <img
        :src="currentBg"
        class="bg-image"
        :class="{ loaded: bgLoaded, error: bgError }"
        @load="bgLoaded = true"
        @error="onBgError"
        alt=""
      />
      <div class="bg-overlay"></div>
    </div>

    <!-- 星空粒子覆盖层 -->
    <div class="bg-layer">
      <div class="stars">
        <div v-for="i in 60" :key="i" class="star" :style="getStarStyle(i)"></div>
      </div>
      <div v-for="i in 3" :key="'shoot-'+i" class="shooting-star" :style="getShootingStarStyle(i)"></div>
      <div class="spirit-lights">
        <div v-for="i in 15" :key="'sp-'+i" class="spirit-light" :style="getSpiritLightStyle(i)"></div>
      </div>
    </div>

    <!-- 装饰边框 -->
    <div class="ornaments">
      <div class="corner tl">
        <span class="corner-line h"></span><span class="corner-line v"></span>
        <span class="corner-diamond">◆</span>
      </div>
      <div class="corner tr">
        <span class="corner-line h"></span><span class="corner-line v"></span>
        <span class="corner-diamond">◆</span>
      </div>
      <div class="corner bl">
        <span class="corner-line h"></span><span class="corner-line v"></span>
        <span class="corner-diamond">◆</span>
      </div>
      <div class="corner br">
        <span class="corner-line h"></span><span class="corner-line v"></span>
        <span class="corner-diamond">◆</span>
      </div>
    </div>

    <!-- 主内容 -->
    <div class="main-content">
      <div class="title-section fade-in">
        <div class="title-glow-ring"></div>
        <div class="title-decoration">
          <span class="deco-line"></span>
          <span class="deco-diamond">◇</span>
          <span class="deco-line"></span>
        </div>
        <h1 class="game-title">
          <span class="title-cn">飘渺修仙录</span>
          <span class="title-en">REALM OF MYSTIC CULTIVATION</span>
        </h1>
        <div class="title-decoration bottom">
          <span class="deco-line"></span>
          <span class="deco-diamond">◆</span>
          <span class="deco-line"></span>
        </div>
        <p class="subtitle">—— 无尽星空，无尽仙途 ——</p>
      </div>

      <!-- API未配置提示 -->
      <Transition name="popup-fade">
        <div v-if="showApiWarning" class="api-warning">
          <i class="fas fa-exclamation-triangle"></i>
          <div class="warning-text">
            <strong>未配置API</strong>
            <span>请先配置AI接口后再开始游戏</span>
          </div>
          <button class="warning-btn" @click="$emit('settings')">
            <i class="fas fa-cog"></i> 前往配置
          </button>
        </div>
      </Transition>

      <!-- 菜单按钮 -->
      <div class="menu-section fade-in-up">
        <button class="menu-btn" :class="{ disabled: !apiConfigured }" @click="handleNewGame" @mouseenter="playHover">
          <div class="btn-frame">
            <span class="frame-corner tl"></span><span class="frame-corner tr"></span>
            <span class="frame-corner bl"></span><span class="frame-corner br"></span>
          </div>
          <div class="btn-content">
            <i class="fas fa-play btn-icon"></i>
            <div class="btn-text">
              <span class="cn">开始新游戏</span>
              <span class="en">NEW GAME</span>
            </div>
          </div>
          <div class="btn-glow"></div>
        </button>

        <button class="menu-btn" :class="{ disabled: !apiConfigured }" @click="handleContinue" @mouseenter="playHover">
          <div class="btn-frame">
            <span class="frame-corner tl"></span><span class="frame-corner tr"></span>
            <span class="frame-corner bl"></span><span class="frame-corner br"></span>
          </div>
          <div class="btn-content">
            <i class="fas fa-book-open btn-icon"></i>
            <div class="btn-text">
              <span class="cn">继续游戏</span>
              <span class="en">CONTINUE</span>
            </div>
          </div>
          <div class="btn-glow"></div>
        </button>

        <button class="menu-btn settings-btn" @click="$emit('settings')" @mouseenter="playHover">
          <div class="btn-frame">
            <span class="frame-corner tl"></span><span class="frame-corner tr"></span>
            <span class="frame-corner bl"></span><span class="frame-corner br"></span>
          </div>
          <div class="btn-content">
            <i class="fas fa-cog btn-icon"></i>
            <div class="btn-text">
              <span class="cn">系统设置</span>
              <span class="en">SETTINGS</span>
            </div>
          </div>
          <span v-if="!apiConfigured" class="config-badge">
            <i class="fas fa-exclamation-circle"></i> 需配置API
          </span>
          <div class="btn-glow"></div>
        </button>
      </div>
    </div>

    <!-- 底部 -->
    <div class="footer-info">
      <span class="version">v1.0 — 飘渺修仙录 TRPG</span>
      <span class="footer-hint" v-if="apiConfigured">PRESS ANY KEY TO START</span>
      <span class="footer-hint warning" v-else>
        <i class="fas fa-plug"></i> 请先配置API密钥
      </span>
      <span class="image-credit" v-if="!bgError">背景图: 缥缈修仙录 ©居尘工作室</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useGameStore } from '../stores/gameStore.js'

const props = defineProps({
  apiConfigured: { type: Boolean, default: false }
})

const emit = defineEmits(['newGame', 'continue', 'settings'])

const store = useGameStore()

// 缥缈修仙录 Steam 官方图片URL
const bgImages = [
  'https://cdn.cloudflare.steamstatic.com/steam/apps/1740920/library_hero.jpg',
  'https://cdn.cloudflare.steamstatic.com/steam/apps/1740920/header.jpg',
  'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1740920/library_hero.jpg',
  'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1740920/header.jpg'
]

const currentBgIndex = ref(0)
const bgLoaded = ref(false)
const bgError = ref(false)
const showApiWarning = ref(false)

const currentBg = computed(() => bgImages[currentBgIndex.value])

function onBgError() {
  if (currentBgIndex.value < bgImages.length - 1) {
    currentBgIndex.value++
    bgLoaded.value = false
  } else {
    bgError.value = true
  }
}

function handleNewGame() {
  if (!props.apiConfigured) {
    showApiWarning.value = true
    setTimeout(() => { showApiWarning.value = false }, 4000)
    return
  }
  emit('newGame')
}

function handleContinue() {
  if (!props.apiConfigured) {
    showApiWarning.value = true
    setTimeout(() => { showApiWarning.value = false }, 4000)
    return
  }
  emit('continue')
}

function playHover() {}

function getStarStyle(i) {
  return {
    left: Math.random() * 100 + '%', top: Math.random() * 100 + '%',
    width: (Math.random() * 2 + 1) + 'px', height: (Math.random() * 2 + 1) + 'px',
    animationDelay: Math.random() * 5 + 's', animationDuration: (Math.random() * 3 + 2) + 's',
    opacity: Math.random() * 0.5 + 0.2
  }
}

function getShootingStarStyle(i) {
  return {
    left: Math.random() * 80 + '%', top: Math.random() * 40 + '%',
    animationDelay: (Math.random() * 8 + i * 2) + 's', animationDuration: (Math.random() * 2 + 1) + 's'
  }
}

function getSpiritLightStyle(i) {
  return {
    left: Math.random() * 100 + '%', animationDelay: Math.random() * 10 + 's',
    animationDuration: (Math.random() * 8 + 6) + 's',
    width: (Math.random() * 4 + 2) + 'px', height: (Math.random() * 4 + 2) + 'px'
  }
}
</script>

<style scoped>
.start-screen {
  width: 100%; height: 100%;
  position: relative;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  overflow: hidden;
  background: radial-gradient(ellipse at center, #111133 0%, #0a0a1a 40%, #050510 100%);
}

/* ===== 背景图片 ===== */
.bg-image-layer {
  position: absolute; inset: 0; z-index: 0;
}
.bg-image {
  width: 100%; height: 100%;
  object-fit: cover;
  opacity: 0;
  transition: opacity 1.5s ease;
}
.bg-image.loaded { opacity: 0.45; }
.bg-image.error { display: none; }
.bg-overlay {
  position: absolute; inset: 0;
  background: radial-gradient(ellipse at center, transparent 30%, rgba(5,5,16,0.7) 70%, rgba(3,3,12,0.9) 100%);
}

/* ===== 粒子层 ===== */
.bg-layer { position: absolute; inset: 0; pointer-events: none; z-index: 1; }

.star { position: absolute; background: #fff; border-radius: 50%; animation: twinkle 3s ease-in-out infinite; }
@keyframes twinkle { 0%,100%{opacity:0.3} 50%{opacity:0.8} }

.shooting-star {
  position: absolute; width: 2px; height: 2px; background: #fff; border-radius: 50%;
  animation: shoot 4s linear infinite;
}
.shooting-star::after {
  content: ''; position: absolute; top: 50%; transform: translateY(-50%);
  width: 60px; height: 1px; background: linear-gradient(90deg, rgba(255,255,255,0.8), transparent);
}
@keyframes shoot {
  0%{transform:translateX(0) translateY(0);opacity:1}
  70%{opacity:1}
  100%{transform:translateX(-300px) translateY(200px);opacity:0}
}

.spirit-light {
  position: absolute; top: -10px; background: #d4a853; border-radius: 50%;
  animation: floatDown 10s linear infinite; box-shadow: 0 0 6px rgba(212,168,83,0.6);
}
@keyframes floatDown {
  0%{transform:translateY(-20px) rotate(0deg);opacity:0}
  10%{opacity:1}
  90%{opacity:0.5}
  100%{transform:translateY(110vh) rotate(720deg);opacity:0}
}

/* ===== 装饰 ===== */
.ornaments { position: absolute; inset: 0; pointer-events: none; z-index: 2; }
.corner { position: absolute; width: 60px; height: 60px; }
.corner.tl { top: 20px; left: 20px; } .corner.tr { top: 20px; right: 20px; }
.corner.bl { bottom: 20px; left: 20px; } .corner.br { bottom: 20px; right: 20px; }
.corner-line { position: absolute; background: rgba(212,168,83,0.25); }
.corner-line.h { width: 40px; height: 1px; } .corner-line.v { width: 1px; height: 40px; }
.corner.tl .corner-line.h,.corner.tl .corner-line.v { top:0;left:0; }
.corner.tr .corner-line.h,.corner.tr .corner-line.v { top:0;right:0; }
.corner.bl .corner-line.h,.corner.bl .corner-line.v { bottom:0;left:0; }
.corner.br .corner-line.h,.corner.br .corner-line.v { bottom:0;right:0; }
.corner-diamond { position: absolute; top: 2px; color: rgba(212,168,83,0.5); font-size: 10px; }
.corner.tl .corner-diamond { left: 2px; } .corner.tr .corner-diamond { right: 2px; }
.corner.bl .corner-diamond { left: 2px; } .corner.br .corner-diamond { right: 2px; }

/* ===== 主内容 ===== */
.main-content { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; gap: 30px; }

.title-section { text-align: center; }
.title-glow-ring {
  position: absolute; top: 50%; left: 50%; transform: translate(-50%,-50%);
  width: 350px; height: 350px; border-radius: 50%;
  background: radial-gradient(circle, rgba(212,168,83,0.06) 0%, transparent 70%);
  pointer-events: none;
}
.game-title { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.title-cn {
  font-size: 52px; font-weight: 700; letter-spacing: 12px;
  background: linear-gradient(180deg, #ffd700 0%, #d4a853 40%, #b8860b 100%);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  background-clip: text;
  filter: drop-shadow(0 0 25px rgba(212,168,83,0.4));
}
.title-en {
  font-size: 12px; letter-spacing: 6px;
  color: rgba(212,168,83,0.45); font-weight: 300;
}
.title-decoration { display: flex; align-items: center; gap: 12px; margin: 8px 0; }
.title-decoration.bottom { margin-top: 0; }
.deco-line { width: 60px; height: 1px; background: linear-gradient(90deg,transparent,rgba(212,168,83,0.5),transparent); }
.deco-diamond { color: rgba(212,168,83,0.65); font-size: 10px; }
.subtitle { color: rgba(184,168,144,0.5); font-size: 14px; letter-spacing: 4px; margin-top: 8px; }

/* ===== API警告 ===== */
.api-warning {
  display: flex; align-items: center; gap: 12px;
  padding: 12px 24px;
  background: rgba(239,68,68,0.1);
  border: 1px solid rgba(239,68,68,0.3);
  border-radius: 8px;
  animation: fadeInUp 0.3s ease;
}
.api-warning i { color: #f59e0b; font-size: 20px; }
.warning-text { display: flex; flex-direction: column; gap: 2px; }
.warning-text strong { font-size: 13px; color: #f59e0b; }
.warning-text span { font-size: 11px; color: rgba(184,168,144,0.6); }
.warning-btn {
  padding: 6px 14px;
  background: rgba(239,68,68,0.15);
  border: 1px solid rgba(239,68,68,0.3);
  border-radius: 6px;
  color: #f59e0b; font-size: 12px; cursor: pointer;
  display: flex; align-items: center; gap: 6px;
  white-space: nowrap;
}
.warning-btn:hover { background: rgba(239,68,68,0.25); border-color: rgba(239,68,68,0.5); }

@keyframes fadeInUp { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }

/* ===== 菜单 ===== */
.menu-section { display: flex; flex-direction: column; gap: 14px; width: 320px; }

.menu-btn {
  position: relative; width: 100%; padding: 16px 28px;
  background: rgba(15,14,28,0.75); border: 1px solid rgba(212,168,83,0.15);
  border-radius: 4px; cursor: pointer; transition: all 0.3s ease; overflow: hidden;
}
.menu-btn:hover:not(.disabled) {
  border-color: rgba(212,168,83,0.45); background: rgba(25,22,42,0.85);
  transform: translateX(8px);
}
.menu-btn.disabled {
  opacity: 0.5; cursor: not-allowed;
  border-color: rgba(255,255,255,0.06);
}
.menu-btn.disabled:hover { transform: none; }

.settings-btn { border-color: rgba(212,168,83,0.25); }

.btn-frame { position: absolute; inset: 0; pointer-events: none; }
.frame-corner { position: absolute; width: 12px; height: 12px; border-color: rgba(212,168,83,0.35); border-style: solid; transition: all 0.3s ease; }
.frame-corner.tl{top:4px;left:4px;border-width:1px 0 0 1px}
.frame-corner.tr{top:4px;right:4px;border-width:1px 1px 0 0}
.frame-corner.bl{bottom:4px;left:4px;border-width:0 0 1px 1px}
.frame-corner.br{bottom:4px;right:4px;border-width:0 1px 1px 0}
.menu-btn:hover:not(.disabled) .frame-corner { border-color: rgba(212,168,83,0.65); width:16px;height:16px; }

.btn-content { display: flex; align-items: center; gap: 16px; position: relative; z-index: 1; }
.btn-icon { font-size: 18px; color: rgba(212,168,83,0.6); width: 28px; text-align: center; transition: all 0.3s ease; }
.menu-btn:hover:not(.disabled) .btn-icon { color: #ffd700; }
.btn-text { display: flex; flex-direction: column; }
.btn-text .cn { font-size: 18px; font-weight: 600; color: #e0d5c0; letter-spacing: 4px; }
.btn-text .en { font-size: 10px; color: rgba(212,168,83,0.35); letter-spacing: 3px; }
.btn-glow {
  position: absolute; top: 50%; left: -50%; width: 200%; height: 200%;
  background: radial-gradient(ellipse at center, rgba(212,168,83,0.08) 0%, transparent 70%);
  opacity: 0; transition: opacity 0.3s ease; pointer-events: none; transform: translateY(-50%);
}
.menu-btn:hover:not(.disabled) .btn-glow { opacity: 1; }

.config-badge {
  position: absolute; right: 12px; top: 50%; transform: translateY(-50%);
  font-size: 9px; color: #f59e0b; display: flex; align-items: center; gap: 3px;
  padding: 2px 8px; background: rgba(245,158,11,0.1); border: 1px solid rgba(245,158,11,0.2);
  border-radius: 10px; animation: pulse 2s ease-in-out infinite;
}

/* ===== 底部 ===== */
.footer-info {
  position: absolute; bottom: 25px; z-index: 2;
  display: flex; flex-direction: column; align-items: center; gap: 4px;
}
.version { font-size: 11px; color: rgba(184,168,144,0.25); letter-spacing: 2px; }
.footer-hint { font-size: 10px; color: rgba(212,168,83,0.2); letter-spacing: 4px; }
.footer-hint.warning { color: rgba(245,158,11,0.35); display: flex; align-items: center; gap: 4px; }
.image-credit { font-size: 9px; color: rgba(184,168,144,0.15); margin-top: 4px; }
@keyframes pulse { 0%,100%{opacity:0.6} 50%{opacity:1} }

.popup-fade-enter-active,.popup-fade-leave-active { transition: all 0.4s ease; }
.popup-fade-enter-from,.popup-fade-leave-to { opacity: 0; transform: translateY(-10px); }

/* ===== 移动端 ===== */
@media (max-width: 768px) {
  .title-cn { font-size: 36px; letter-spacing: 8px; }
  .title-en { font-size: 10px; letter-spacing: 4px; }
  .subtitle { font-size: 12px; }
  .menu-section { width: 280px; gap: 10px; }
  .menu-btn { padding: 14px 20px; }
  .btn-text .cn { font-size: 16px; }
  .corner { width: 40px; height: 40px; }
  .corner-line.h { width: 25px; } .corner-line.v { height: 25px; }
  .config-badge { font-size: 8px; right: 8px; }
}

@media (max-width: 480px) {
  .title-cn { font-size: 28px; letter-spacing: 5px; }
  .menu-section { width: 250px; gap: 8px; }
  .menu-btn { padding: 12px 16px; }
  .btn-text .cn { font-size: 15px; letter-spacing: 2px; }
  .btn-text .en { font-size: 8px; }
  .api-warning { flex-direction: column; align-items: flex-start; padding: 10px 16px; }
  .warning-btn { align-self: stretch; justify-content: center; }
  .footer-info { bottom: 15px; }
  .image-credit { font-size: 7px; }
}
</style>
