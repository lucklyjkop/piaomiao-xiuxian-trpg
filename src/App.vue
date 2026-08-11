<template>
  <div id="app-root">
    <StartScreen
      v-if="store.currentScreen === 'start'"
      :apiConfigured="apiConfigured"
      @newGame="handleNewGame"
      @continue="handleContinue"
      @settings="openSettings('api')"
    />
    <DifficultySelect v-else-if="store.currentScreen === 'difficulty'" @confirm="onDifficultyConfirm" @back="store.navigateTo('start')" />
    <RaceSelect v-else-if="store.currentScreen === 'race'" @confirm="onRaceConfirm" @back="store.navigateTo('difficulty')" />
    <TalentSelect v-else-if="store.currentScreen === 'talent'" :availablePoints="pendingTalentPoints" @confirm="onTalentConfirm" @back="store.navigateTo('race')" />
    <BirthplaceMap v-else-if="store.currentScreen === 'birthplace'" @confirm="onBirthplaceConfirm" @back="store.navigateTo('talent')" />
    <GameMain v-else-if="store.currentScreen === 'game'" @settings="openSettings('api')" @exit="handleExitGame" />
    <SettingsPanel v-if="store.currentScreen === 'settings'" :initialTab="settingsTab" @close="goBackFromSettings" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useGameStore } from './stores/gameStore.js'

import StartScreen from './components/StartScreen.vue'
import DifficultySelect from './components/DifficultySelect.vue'
import RaceSelect from './components/RaceSelect.vue'
import TalentSelect from './components/TalentSelect.vue'
import BirthplaceMap from './components/BirthplaceMap.vue'
import GameMain from './components/GameMain.vue'
import SettingsPanel from './components/SettingsPanel.vue'

const store = useGameStore()
const pendingDifficulty = ref(null)
const pendingRace = ref(null)
const pendingTalentPoints = ref(10)
const settingsTab = ref('api')
let previousScreen = 'start'

// API是否已配置
const apiConfigured = computed(() => {
  return !!(store.apiConfig.apiKey && store.apiConfig.apiKey.trim().length > 0)
})

function handleNewGame() { previousScreen = 'start'; store.navigateTo('difficulty') }
function onDifficultyConfirm(d) { pendingDifficulty.value = d; store.navigateTo('race') }
function onRaceConfirm(r) { pendingRace.value = r; pendingTalentPoints.value = r.talentPoints; store.navigateTo('talent') }
function onTalentConfirm(data) {
  store.initNewGame(pendingDifficulty.value, pendingRace.value)
  store.player.spiritRoot = data.spiritRoot
  store.player.talents = data.talents
  store.navigateTo('birthplace')
}
async function onBirthplaceConfirm(data) {
  const planet = data.planet || data
  const region = data.region || null
  store.player.planet = planet.id
  
  const locationName = region ? `${planet.name} · ${region.name}` : planet.name
  const locationDesc = region ? `${region.desc}` : planet.desc
  
  store.addMemory('background', `出生于${locationName}，${locationDesc}`)
  store.addMemory('milestone', `选择了${locationName}作为修仙起点`)
  store.setVariable('birthplace_planet', planet.id)
  if (region) store.setVariable('birthplace_region', region.name)
  
  store.storyHistory.push({
    role: 'system',
    content: `${locationName}。${locationDesc}`,
    timestamp: Date.now()
  })
  await store.saveGame('auto')
  store.navigateTo('game')
}
function openSettings(tab = 'api') {
  previousScreen = store.currentScreen === 'settings' ? previousScreen : store.currentScreen
  settingsTab.value = tab
  store.navigateTo('settings')
}
function handleContinue() {
  // 点击“继续游戏”打开存档选择界面
  openSettings('saves')
}
function goBackFromSettings() { store.navigateTo(previousScreen) }
function handleExitGame() { store.saveGame('auto'); store.navigateTo('start') }

onMounted(() => {
  store.init()
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key === 's') { e.preventDefault(); if (store.currentScreen === 'game') store.saveGame('auto') }
  })
})
</script>

<style>#app-root { width: 100%; height: 100%; position: relative; }</style>
