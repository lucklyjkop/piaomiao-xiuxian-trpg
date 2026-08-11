<template>
  <div class="settings-overlay" @click.self="$emit('close')">
    <!-- 背景图片 -->
    <div class="settings-bg">
      <img
        :src="bgUrl"
        class="bg-image"
        @load="bgLoaded = true"
        @error="tryNextBg"
        :class="{ loaded: bgLoaded }"
        alt=""
      />
      <div class="bg-overlay"></div>
    </div>
    <div class="settings-modal fade-in">
      <div class="modal-header">
        <h2><i class="fas fa-cog"></i> 系统设置</h2>
        <button class="close-btn" @click="$emit('close')"><i class="fas fa-times"></i></button>
      </div>
      <div class="modal-body">
        <div class="tabs">
          <button v-for="tab in tabs" :key="tab.id" class="tab-btn" :class="{ active: activeTab === tab.id }" @click="activeTab = tab.id">
            <i :class="'fas ' + tab.icon"></i> {{ tab.label }}
          </button>
        </div>
        <div class="tab-content custom-scroll">
          <ApiSettings v-if="activeTab === 'api'" />
          <div v-if="activeTab === 'preset'" class="tab-panel"><PresetSettings /></div>
          <div v-if="activeTab === 'worldbook'" class="tab-panel"><WorldBookSettings /></div>
          <div v-if="activeTab === 'game'" class="tab-panel">
            <div class="setting-group">
              <h3>显示设置</h3>
              <div class="setting-row"><span>字体大小</span><select v-model="store.gameSettings.fontSize" class="setting-select"><option value="small">小</option><option value="medium">中</option><option value="large">大</option></select></div>
              <div class="setting-row"><span>自动滚动</span><label class="toggle"><input type="checkbox" v-model="store.gameSettings.autoScroll" /><span class="toggle-slider"></span></label></div>
            </div>
          </div>
          <SaveLoadPanel v-if="activeTab === 'saves'" />
          <div v-if="activeTab === 'about'" class="tab-panel"><div class="about-section"><h3>飘渺修仙录 TRPG</h3><p>版本: v1.0.0</p><p>融合《飘渺之旅》星球体系与《飘渺修仙录》修炼体系的文字冒险游戏。</p><div class="about-credits"><p>世界观参考: 萧潜《飘渺之旅》· 居尘工作室《飘渺修仙录》</p><p>技术栈: Vue 3 + Three.js + Pinia</p></div></div></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useGameStore } from '../stores/gameStore.js'
import ApiSettings from './ApiSettings.vue'
import PresetSettings from './PresetSettings.vue'
import WorldBookSettings from './WorldBookSettings.vue'
import SaveLoadPanel from './SaveLoadPanel.vue'

const props = defineProps({
  initialTab: { type: String, default: 'api' }
})
defineEmits(['close'])
const store = useGameStore()
const activeTab = ref(props.initialTab)

// 背景图片
const bgUrls = [
  'https://cdn.cloudflare.steamstatic.com/steam/apps/1740920/library_hero.jpg',
  'https://cdn.cloudflare.steamstatic.com/steam/apps/1740920/header.jpg',
  'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1740920/library_hero.jpg',
  'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1740920/header.jpg'
]
const bgIndex = ref(0)
const bgUrl = ref(bgUrls[0])
const bgLoaded = ref(false)

function tryNextBg() {
  if (bgIndex.value < bgUrls.length - 1) {
    bgIndex.value++
    bgUrl.value = bgUrls[bgIndex.value]
    bgLoaded.value = false
  }
}

const tabs = [
  { id: 'api', label: 'API配置', icon: 'fa-plug' },
  { id: 'preset', label: '预设系统', icon: 'fa-sliders-h' },
  { id: 'worldbook', label: '世界书', icon: 'fa-book-atlas' },
  { id: 'game', label: '游戏设置', icon: 'fa-sliders' },
  { id: 'saves', label: '存档管理', icon: 'fa-floppy-disk' },
  { id: 'about', label: '关于', icon: 'fa-info-circle' }
]
</script>

<style scoped>
.settings-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); display: flex; align-items: center; justify-content: center; z-index: 1000; backdrop-filter: blur(4px); }

/* 背景图片 */
.settings-bg { position: absolute; inset: 0; z-index: 0; overflow: hidden; }
.settings-bg .bg-image { width: 100%; height: 100%; object-fit: cover; opacity: 0; transition: opacity 1.5s ease; }
.settings-bg .bg-image.loaded { opacity: 0.3; }
.settings-bg .bg-overlay { position: absolute; inset: 0; background: radial-gradient(ellipse at center, rgba(5,5,20,0.5) 0%, rgba(3,3,16,0.85) 100%); }

.settings-modal { position: relative; z-index: 1; width: 90%; max-width: 750px; max-height: 85vh; background: rgba(15,15,35,0.98); border: 1px solid rgba(212,168,83,0.3); border-radius: 12px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 20px 60px rgba(0,0,0,0.5); }
.modal-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; border-bottom: 1px solid rgba(212,168,83,0.15); }
.modal-header h2 { font-size: 18px; color: #d4a853; display: flex; align-items: center; gap: 8px; }
.close-btn { width: 32px; height: 32px; border: 1px solid rgba(255,255,255,0.1); border-radius: 50%; color: rgba(184,168,144,0.6); display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 14px; }
.close-btn:hover { border-color: rgba(255,255,255,0.3); color: #fff; }
.modal-body { flex: 1; overflow: hidden; display: flex; flex-direction: column; }
.tabs { display: flex; gap: 2px; padding: 8px 16px; border-bottom: 1px solid rgba(212,168,83,0.1); flex-wrap: wrap; }
.tab-btn { padding: 8px 14px; border: none; background: none; color: rgba(184,168,144,0.5); font-size: 13px; cursor: pointer; border-radius: 6px 6px 0 0; display: flex; align-items: center; gap: 6px; transition: all 0.2s; }
.tab-btn:hover { color: #d4a853; }
.tab-btn.active { color: #ffd700; border-bottom: 2px solid #d4a853; margin-bottom: -1px; }
.tab-content { flex: 1; overflow-y: auto; padding: 16px 20px; }
.custom-scroll::-webkit-scrollbar { width: 4px; }
.custom-scroll::-webkit-scrollbar-thumb { background: rgba(212,168,83,0.2); border-radius: 2px; }
.tab-panel { height: 100%; }
.setting-group { margin-bottom: 20px; }
.setting-group h3 { font-size: 14px; color: #d4a853; margin-bottom: 12px; }
.setting-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; font-size: 13px; color: rgba(184,168,144,0.8); }
.setting-select { padding: 6px 12px; background: rgba(0,0,0,0.3); border: 1px solid rgba(212,168,83,0.2); border-radius: 4px; color: #e0d5c0; font-size: 12px; outline: none; }
.toggle { position: relative; display: inline-block; width: 44px; height: 24px; }
.toggle input { opacity: 0; width: 0; height: 0; }
.toggle-slider { position: absolute; inset: 0; background: rgba(0,0,0,0.4); border: 1px solid rgba(212,168,83,0.2); border-radius: 24px; cursor: pointer; transition: all 0.3s; }
.toggle-slider::before { content: ''; position: absolute; left: 3px; top: 2px; width: 18px; height: 18px; background: #d4a853; border-radius: 50%; transition: transform 0.3s; }
.toggle input:checked + .toggle-slider { background: rgba(212,168,83,0.2); border-color: #d4a853; }
.toggle input:checked + .toggle-slider::before { transform: translateX(18px); }
.about-section { text-align: center; padding: 20px; }
.about-section h3 { font-size: 20px; color: #ffd700; margin-bottom: 8px; }
.about-section p { color: rgba(184,168,144,0.6); font-size: 13px; line-height: 1.8; }
.about-credits { margin-top: 16px; padding-top: 16px; border-top: 1px solid rgba(212,168,83,0.1); }
.about-credits p { font-size: 11px; color: rgba(184,168,144,0.4); }
.fade-in { animation: fadeIn 0.3s ease; }
@keyframes fadeIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
@media (max-width: 768px) { .settings-modal { width: 100%; max-width: 100%; max-height: 100vh; border-radius: 0; } .tabs { overflow-x: auto; flex-wrap: nowrap; gap: 4px; } .tab-btn { font-size: 11px; padding: 6px 10px; white-space: nowrap; } .modal-header { padding: 12px 16px; } .tab-content { padding: 12px; } }
@media (max-width: 480px) { .tab-btn { font-size: 10px; padding: 5px 8px; } .tab-btn i { display: none; } .modal-header h2 { font-size: 15px; } }
</style>
