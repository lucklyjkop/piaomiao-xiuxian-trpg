<template>
  <div class="story-panel">
    <!-- 故事历史区 -->
    <div class="story-history custom-scroll" ref="historyRef">
      <div class="story-intro" v-if="store.storyHistory.length <= 1">
        <div class="intro-icon"><i class="fas fa-galaxy"></i></div>
        <h3>飘渺修仙录</h3>
        <p>无尽星空，无尽仙途。</p>
        <p class="intro-desc">
          你出身{{ raceName }}，拥有{{ spiritRootName }}，
          从{{ store.currentPlanet?.name || '封缘星' }}开始了修仙之路。
          仙途漫漫，且行且珍惜。
        </p>
        <p class="intro-hint">—— 输入你的行动或选择下方选项开始冒险 ——</p>
      </div>

      <div v-for="(msg, idx) in store.storyHistory.slice(1)" :key="idx" class="message" :class="msg.role" @contextmenu.prevent="onContextMenu($event, idx + 1)">
        <div class="msg-avatar">
          <i v-if="msg.role === 'player'" class="fas fa-user"></i>
          <i v-else class="fas fa-yin-yang"></i>
        </div>
        <div class="msg-content">
          <div class="msg-text" v-html="renderMarkdown(msg.content)"></div>
          <div class="msg-time">{{ formatTime(msg.timestamp) }}</div>
        </div>
      </div>

      <div v-if="isLoading" class="loading-indicator">
        <span class="loading-dot"></span><span class="loading-dot"></span><span class="loading-dot"></span>
        <span class="loading-text">天道推演中...</span>
      </div>
    </div>

    <!-- 选项区域 -->
    <div v-if="currentChoices.length > 0 && !isLoading" class="choices-area">
      <button v-for="(choice, idx) in currentChoices" :key="idx" class="choice-btn" @click="selectChoice(choice)">
        <span class="choice-num">{{ idx + 1 }}</span>
        <span class="choice-text">{{ choice }}</span>
      </button>
    </div>

    <!-- 输入区域 -->
    <div class="input-area">
      <div class="input-wrapper">
        <textarea ref="inputRef" v-model="userInput" class="story-input" placeholder="输入你的行动..." rows="1"
          @keydown.enter.exact.prevent="sendMessage" @input="autoResize" :disabled="isLoading"></textarea>
        <button class="send-btn" @click="sendMessage" :disabled="!userInput.trim() || isLoading">
          <i class="fas fa-paper-plane"></i>
        </button>
      </div>
    </div>

    <!-- 右键菜单 -->
    <MessageContextMenu ref="ctxMenuRef" @reroll="handleReroll" @delete="handleDeleteMsg" />
  </div>
</template>

<script setup>
import { ref, nextTick, onMounted } from 'vue'
import { useGameStore } from '../stores/gameStore.js'
import { SPIRIT_ROOTS, RACES } from '../data/worldData.js'
import { sendToAI, runSideTasks } from '../utils/api.js'
import { marked } from 'marked'
import { dbSaveSnapshot, dbGetSnapshot, dbDeleteSnapshotsFrom, dbDeleteMessagesFrom, dbSaveMessages } from '../utils/db.js'
import MessageContextMenu from './MessageContextMenu.vue'

const store = useGameStore()
const userInput = ref('')
const isLoading = ref(false)
const currentChoices = ref([])
const historyRef = ref(null)
const inputRef = ref(null)
const ctxMenuRef = ref(null)
const targetMsgIndex = ref(-1)

// 暴露给父组件
function sendPredefinedMessage(msg) {
  userInput.value = msg
  sendMessage()
}

defineExpose({ sendPredefinedMessage })

const raceName = RACES.find(r => r.id === store.player.race)?.name || '未知'
const spiritRootName = SPIRIT_ROOTS.find(r => r.id === store.player.spiritRoot)?.name || '未知'

function renderMarkdown(text) {
  if (!text) return ''
  try { return marked.parse(text) } catch { return text }
}

function formatTime(ts) {
  if (!ts) return ''
  return new Date(ts).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}

function autoResize() {
  const el = inputRef.value
  if (el) { el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 120) + 'px' }
}

async function sendMessage() {
  const msg = userInput.value.trim()
  if (!msg || isLoading.value) return
  userInput.value = ''; currentChoices.value = []

  store.storyHistory.push({ role: 'player', content: msg, timestamp: Date.now() })
  isLoading.value = true
  await scrollToBottom()

  // 保存当前层级快照（用于回滚）
  const layerIdx = store.storyHistory.length - 1
  await dbSaveSnapshot(layerIdx, {
    player: JSON.parse(JSON.stringify(store.player)),
    globalVariables: JSON.parse(JSON.stringify(store.globalVariables)),
    memories: JSON.parse(JSON.stringify(store.memories)),
    allMemories: JSON.parse(JSON.stringify(store.allMemories)),
    variableList: JSON.parse(JSON.stringify(store.variableList)),
    surroundingNpcs: JSON.parse(JSON.stringify(store.surroundingNpcs))
  })

  try {
    let result
    if (!store.apiConfig.apiKey) {
      throw new Error('请先在设置中配置API密钥')
    }
    result = await sendToAI(msg, store.storyHistory)

    store.storyHistory.push({ role: 'system', content: result.narrative, timestamp: Date.now() })

    if (result.choices && result.choices.length > 0) {
      currentChoices.value = result.choices
    }

    // 触发副任务（变量+记忆独立API调用）
    runSideTasks(store.storyHistory)
    // 保存消息到DB
    dbSaveMessages(store.storyHistory).catch(() => {})
  } catch (err) {
    store.storyHistory.push({
      role: 'system',
      content: `【天道紊乱】${err.message}。请检查API配置或稍后重试。`,
      timestamp: Date.now()
    })
  } finally {
    isLoading.value = false
    await scrollToBottom()
  }
}

function selectChoice(choice) { userInput.value = choice; sendMessage() }

// 右键菜单
function onContextMenu(e, msgIndex) {
  targetMsgIndex.value = msgIndex
  ctxMenuRef.value?.show(e)
}

async function handleReroll(msgIndex) {
  const idx = msgIndex
  if (idx < 0 || idx >= store.storyHistory.length) return
  
  // 回滚到上一层的快照
  const prevSnapshot = await dbGetSnapshot(idx - 1)
  if (prevSnapshot) {
    store.player = prevSnapshot.player || store.player
    store.globalVariables = prevSnapshot.globalVariables || {}
    store.memories = prevSnapshot.memories || []
    store.allMemories = prevSnapshot.allMemories || []
    store.variableList = prevSnapshot.variableList || []
    if (prevSnapshot.surroundingNpcs) store.surroundingNpcs = prevSnapshot.surroundingNpcs
  }
  
  // 删除本层及之后的消息
  store.storyHistory = store.storyHistory.slice(0, idx)
  await dbDeleteMessagesFrom(store.storyHistory[idx - 1]?.id || 0)
  await dbDeleteSnapshotsFrom(idx)
  await dbSaveMessages(store.storyHistory)
  
  // 重新发送上一层的用户消息
  const lastUserMsg = store.storyHistory.filter(h => h.role === 'player').slice(-1)[0]
  if (lastUserMsg) {
    userInput.value = lastUserMsg.content
    sendMessage()
  }
}

async function handleDeleteMsg(msgIndex) {
  const idx = msgIndex
  if (idx < 0 || idx >= store.storyHistory.length) return
  
  // 回滚到上一层快照
  const prevSnapshot = await dbGetSnapshot(idx - 1)
  if (prevSnapshot) {
    store.player = prevSnapshot.player || store.player
    store.globalVariables = prevSnapshot.globalVariables || {}
    store.memories = prevSnapshot.memories || []
    store.allMemories = prevSnapshot.allMemories || []
    store.variableList = prevSnapshot.variableList || []
    if (prevSnapshot.surroundingNpcs) store.surroundingNpcs = prevSnapshot.surroundingNpcs
  }
  
  // 删除
  store.storyHistory = store.storyHistory.slice(0, idx)
  await dbDeleteMessagesFrom(store.storyHistory[idx - 1]?.id || 0)
  await dbDeleteSnapshotsFrom(idx)
  await dbSaveMessages(store.storyHistory)
}

async function scrollToBottom() {
  await nextTick()
  if (historyRef.value) historyRef.value.scrollTop = historyRef.value.scrollHeight
}

onMounted(() => {
  if (store.storyHistory.length <= 1) {
    currentChoices.value = ['环顾四周，观察所在之地', '检查随身物品和功法', '感应天地灵气开始修炼', '寻找附近的修士聚落']
  }
})
</script>

<style scoped>
.story-panel { display: flex; flex-direction: column; height: 100%; background: rgba(8,8,22,0.6); }
.story-history { flex: 1; overflow-y: auto; padding: 20px; display: flex; flex-direction: column; gap: 16px; }
.custom-scroll::-webkit-scrollbar { width: 4px; }
.custom-scroll::-webkit-scrollbar-thumb { background: rgba(212,168,83,0.2); border-radius: 2px; }
.story-intro { text-align: center; padding: 40px 20px; }
.intro-icon { font-size: 48px; color: #d4a853; margin-bottom: 12px; }
.story-intro h3 { font-size: 24px; color: #ffd700; letter-spacing: 6px; margin-bottom: 8px; }
.story-intro p { color: rgba(184,168,144,0.6); font-size: 13px; }
.intro-desc { margin-top: 12px; color: rgba(184,168,144,0.5) !important; font-size: 12px !important; line-height: 1.8; max-width: 400px; margin-left: auto; margin-right: auto; }
.intro-hint { margin-top: 20px; font-size: 11px !important; color: rgba(212,168,83,0.3) !important; animation: pulse 2s ease-in-out infinite; }
.message { display: flex; gap: 10px; animation: fadeInUp 0.3s ease; }
@keyframes fadeInUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
.msg-avatar { width: 32px; height: 32px; border-radius: 50%; background: rgba(15,15,35,0.8); border: 1px solid rgba(212,168,83,0.15); display: flex; align-items: center; justify-content: center; flex-shrink: 0; font-size: 14px; color: rgba(212,168,83,0.6); }
.message.player .msg-avatar { border-color: rgba(96,165,250,0.3); color: rgba(96,165,250,0.6); }
.msg-content { flex: 1; min-width: 0; }
.msg-text { font-size: 14px; line-height: 1.8; color: rgba(220,210,200,0.9); word-wrap: break-word; }
.msg-text :deep(p) { margin-bottom: 8px; }
.msg-text :deep(em) { color: #d4a853; }
.message.player .msg-text { color: rgba(184,200,220,0.9); }
.msg-time { font-size: 10px; color: rgba(184,168,144,0.3); margin-top: 4px; }
.loading-indicator { display: flex; align-items: center; gap: 6px; padding: 12px 0; }
.loading-dot { width: 6px; height: 6px; background: #d4a853; border-radius: 50%; animation: loadingBounce 1.4s ease-in-out infinite; }
.loading-dot:nth-child(2) { animation-delay: 0.2s; } .loading-dot:nth-child(3) { animation-delay: 0.4s; }
.loading-text { font-size: 12px; color: rgba(212,168,83,0.5); margin-left: 6px; }
@keyframes loadingBounce { 0%,80%,100% { transform: scale(0.6); opacity: 0.4; } 40% { transform: scale(1); opacity: 1; } }
.choices-area { display: flex; flex-wrap: wrap; gap: 8px; padding: 12px 20px; border-top: 1px solid rgba(212,168,83,0.1); }
.choice-btn { display: flex; align-items: center; gap: 8px; padding: 8px 16px; background: rgba(15,15,35,0.8); border: 1px solid rgba(212,168,83,0.2); border-radius: 20px; cursor: pointer; transition: all 0.3s; color: rgba(184,168,144,0.8); font-size: 13px; }
.choice-btn:hover { border-color: rgba(212,168,83,0.5); background: rgba(25,20,45,0.9); color: #ffd700; }
.choice-num { width: 20px; height: 20px; border-radius: 50%; background: rgba(212,168,83,0.15); border: 1px solid rgba(212,168,83,0.3); display: flex; align-items: center; justify-content: center; font-size: 11px; color: #d4a853; flex-shrink: 0; }
.input-area { padding: 12px 20px; border-top: 1px solid rgba(212,168,83,0.1); }
.input-wrapper { display: flex; gap: 10px; background: rgba(15,15,35,0.6); border: 1px solid rgba(212,168,83,0.2); border-radius: 24px; padding: 6px 6px 6px 16px; transition: border-color 0.3s; }
.input-wrapper:focus-within { border-color: rgba(212,168,83,0.5); }
.story-input { flex: 1; background: none; border: none; outline: none; color: #e0d5c0; font-size: 14px; font-family: inherit; resize: none; padding: 6px 0; max-height: 100px; }
.story-input::placeholder { color: rgba(184,168,144,0.3); }
.send-btn { width: 36px; height: 36px; border-radius: 50%; background: linear-gradient(135deg, rgba(212,168,83,0.3), rgba(180,130,50,0.2)); border: 1px solid rgba(212,168,83,0.3); color: #d4a853; display: flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; transition: all 0.3s; }
.send-btn:hover:not(:disabled) { border-color: #d4a853; background: linear-gradient(135deg, rgba(212,168,83,0.5), rgba(180,130,50,0.3)); color: #ffd700; }
@keyframes pulse { 0%,100% { opacity: 0.3; } 50% { opacity: 0.6; } }
@media (max-width: 480px) { .story-history { padding: 12px; } .msg-text { font-size: 13px; } .input-area { padding: 8px 12px; } .choices-area { padding: 8px 12px; } .choice-btn { font-size: 12px; padding: 6px 12px; } }
</style>
