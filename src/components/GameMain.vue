<template>
  <div class="game-main">
    <!-- 顶部栏 -->
    <header class="game-header">
      <div class="header-left">
        <button class="header-btn" @click="togglePanel('left')" title="玩家面板">
          <i class="fas fa-user"></i>
        </button>
        <button class="header-btn" @click="saveGame" title="保存"><i class="fas fa-save"></i></button>
        <button class="header-btn hide-mobile" @click="$emit('settings')" title="设置"><i class="fas fa-cog"></i></button>
      </div>
      <div class="header-center">
        <span class="game-title">飘渺修仙录</span>
        <span class="location"><i class="fas fa-globe"></i> <span class="hide-mobile">{{ store.currentPlanet?.name || '封缘星' }}</span></span>
      </div>
      <div class="header-right">
        <button class="header-btn show-mobile" @click="$emit('settings')" title="设置"><i class="fas fa-cog"></i></button>
        <button class="header-btn" @click="togglePanel('right')" title="变量记忆">
          <i class="fas fa-database"></i>
        </button>
        <button class="header-btn" @click="$emit('exit')" title="返回主菜单"><i class="fas fa-door-open"></i></button>
      </div>
    </header>

    <div class="game-body">
      <!-- 左栏：玩家面板 -->
      <Transition name="panel-slide-left">
        <aside v-show="showLeft" class="panel-left">
          <PlayerPanel />
        </aside>
      </Transition>

      <!-- 中栏：故事 -->
      <main class="panel-center">
        <StoryPanel ref="storyPanelRef" />
      </main>

      <!-- 右栏：变量+记忆 -->
      <Transition name="panel-slide-right">
        <aside v-show="showRight" class="panel-right">
        <NpcPanel @talkToNpc="handleTalkToNpc" />
      </aside>
      </Transition>
    </div>

    <!-- 移动端遮罩 -->
    <div v-if="showOverlay" class="mobile-overlay" @click="closePanels"></div>

    <!-- Toast -->
    <Transition name="toast"><div v-if="toastMsg" class="toast">{{ toastMsg }}</div></Transition>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useGameStore } from '../stores/gameStore.js'
import PlayerPanel from './PlayerPanel.vue'
import StoryPanel from './StoryPanel.vue'
import NpcPanel from './NpcPanel.vue'

const emit = defineEmits(['settings', 'exit'])
const store = useGameStore()
const toastMsg = ref('')
const showLeft = ref(true)
const showRight = ref(true)
const isMobile = ref(false)
const showOverlay = ref(false)

function checkMobile() {
  isMobile.value = window.innerWidth < 900
  if (isMobile.value) { showLeft.value = false; showRight.value = false }
  else { showLeft.value = true; showRight.value = true; showOverlay.value = false }
}

function togglePanel(side) {
  if (side === 'left') {
    showLeft.value = !showLeft.value
    // 仅在移动端保持互斥（避免窄屏两栏同时占满）
    if (isMobile.value && showLeft.value && showRight.value) showRight.value = false
  } else {
    showRight.value = !showRight.value
    if (isMobile.value && showRight.value && showLeft.value) showLeft.value = false
  }
  // 遮罩仅在移动端显示
  showOverlay.value = isMobile.value && (showLeft.value || showRight.value)
}

function closePanels() {
  showLeft.value = false; showRight.value = false; showOverlay.value = false
}

async function saveGame() {
  const ok = await store.saveGame('auto')
  if (ok) { toastMsg.value = '已保存'; setTimeout(() => toastMsg.value = '', 2000) }
}

function handleTalkToNpc(npc) {
  // 将NPC对话请求注入StoryPanel
  const msg = `与${npc.name}交谈`
  storyPanelRef.value?.sendPredefinedMessage(msg)
}

let autoSaveTimer = null
onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
  autoSaveTimer = setInterval(() => { store.saveGame('auto') }, 120000)
})

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
  if (autoSaveTimer) clearInterval(autoSaveTimer)
})
</script>

<style scoped>
.game-main { width: 100%; height: 100%; display: flex; flex-direction: column; background: #08081a; }
.game-header { height: 44px; background: rgba(12,12,30,0.95); border-bottom: 1px solid rgba(212,168,83,0.15); display: flex; align-items: center; justify-content: space-between; padding: 0 10px; flex-shrink: 0; z-index: 10; }
.header-left, .header-right { display: flex; gap: 3px; }
.header-btn { width: 34px; height: 34px; display: flex; align-items: center; justify-content: center; border: 1px solid rgba(255,255,255,0.08); border-radius: 4px; color: rgba(184,168,144,0.6); font-size: 13px; cursor: pointer; transition: all 0.2s; background: transparent; }
.header-btn:hover { border-color: rgba(212,168,83,0.3); color: #d4a853; }
.header-center { display: flex; align-items: center; gap: 8px; }
.game-title { font-size: 15px; font-weight: 700; color: #d4a853; letter-spacing: 3px; }
.location { font-size: 11px; color: rgba(184,168,144,0.5); display: flex; align-items: center; gap: 4px; }
.show-mobile { display: none; }

.game-body { flex: 1; display: flex; overflow: hidden; position: relative; }
.panel-left { width: 270px; flex-shrink: 0; border-right: 1px solid rgba(212,168,83,0.1); overflow-y: auto; background: rgba(10,10,25,0.6); }
.panel-center { flex: 1; display: flex; flex-direction: column; overflow: hidden; min-width: 0; }
.panel-right { width: 250px; flex-shrink: 0; border-left: 1px solid rgba(212,168,83,0.1); overflow-y: auto; background: rgba(10,10,25,0.6); display: flex; flex-direction: column; }

/* 移动端遮罩 */
.mobile-overlay { display: none; }

/* Toast */
.toast { position: fixed; top: 60px; left: 50%; transform: translateX(-50%); padding: 8px 24px; background: rgba(30,30,50,0.95); border: 1px solid rgba(212,168,83,0.4); border-radius: 20px; color: #ffd700; font-size: 13px; z-index: 200; pointer-events: none; }
.toast-enter-active, .toast-leave-active { transition: all 0.3s ease; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateX(-50%) translateY(-10px); }

/* 面板滑动动画 */
.panel-slide-left-enter-active, .panel-slide-left-leave-active { transition: all 0.25s ease; }
.panel-slide-left-enter-from, .panel-slide-left-leave-to { transform: translateX(-100%); }
.panel-slide-right-enter-active, .panel-slide-right-leave-active { transition: all 0.25s ease; }
.panel-slide-right-enter-from, .panel-slide-right-leave-to { transform: translateX(100%); }

/* ===== 移动端响应式 ===== */
@media (max-width: 900px) {
  .show-mobile { display: flex; }
  .hide-mobile { display: none !important; }
  
  .panel-left, .panel-right {
    position: absolute; top: 0; bottom: 0; z-index: 50;
    width: 280px; max-width: 85vw;
    box-shadow: 4px 0 20px rgba(0,0,0,0.5);
  }
  .panel-left { left: 0; }
  .panel-right { right: 0; }
  
  .mobile-overlay {
    display: block; position: absolute; inset: 0; z-index: 40;
    background: rgba(0,0,0,0.5); backdrop-filter: blur(2px);
  }
  
  .game-title { font-size: 14px; letter-spacing: 2px; }
}

@media (max-width: 480px) {
  .game-header { height: 40px; padding: 0 6px; }
  .header-btn { width: 30px; height: 30px; font-size: 11px; }
  .game-title { font-size: 13px; letter-spacing: 1px; }
  .panel-left, .panel-right { width: 260px; max-width: 90vw; }
}
</style>
