<template>
  <div class="save-load">
    <div class="save-actions">
      <button class="save-btn" @click="doSave">
        <i class="fas fa-save"></i> 保存当前进度
      </button>
      <button class="save-btn export" @click="doExport">
        <i class="fas fa-file-export"></i> 导出存档
      </button>
      <label class="save-btn import">
        <i class="fas fa-file-import"></i> 导入存档
        <input type="file" accept=".json" @change="doImport" hidden />
      </label>
    </div>

    <div class="divider"></div>

    <h3 class="section-title">存档列表</h3>
    <div class="save-list custom-scroll" v-if="saves.length > 0">
      <div v-for="save in saves" :key="save.slot" class="save-item">
        <div class="save-info">
          <span class="save-name">{{ save.name || '未命名' }}</span>
          <span class="save-meta">
            {{ save.realm }}期 · Lv.{{ save.level }} · {{ save.planet }}
          </span>
          <span class="save-time">{{ formatDate(save.saveTime) }}</span>
        </div>
        <div class="save-item-actions">
          <button class="item-btn load" @click="doLoad(save.slot)" title="加载">
            <i class="fas fa-play"></i>
          </button>
          <button class="item-btn delete" @click="doDelete(save.slot)" title="删除">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      </div>
    </div>
    <div v-else class="no-saves">
      <i class="fas fa-inbox"></i>
      <span>暂无存档</span>
    </div>

    <div v-if="msg" class="save-msg" :class="{ error: msgError }">{{ msg }}</div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useGameStore } from '../stores/gameStore.js'

const store = useGameStore()
const saves = ref([])
const msg = ref('')
const msgError = ref(false)

function showMsg(text, isError = false) {
  msg.value = text
  msgError.value = isError
  setTimeout(() => { msg.value = '' }, 3000)
}

function refreshSaves() {
  saves.value = store.getSaveList()
}

function doSave() {
  const ok = store.saveGame('manual_' + Date.now())
  showMsg(ok ? '保存成功！' : '保存失败', !ok)
  refreshSaves()
}

function doLoad(slot) {
  const ok = store.loadGame(slot)
  showMsg(ok ? '加载成功！' : '加载失败', !ok)
  if (ok) {
    store.navigateTo('game')
  }
}

function doDelete(slot) {
  store.deleteSave(slot)
  showMsg('存档已删除')
  refreshSaves()
}

function doExport() {
  const json = store.exportSave()
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `飘渺修仙录_存档_${new Date().toISOString().slice(0,10)}.json`
  a.click()
  URL.revokeObjectURL(url)
  showMsg('导出成功！')
}

function doImport(e) {
  const file = e.target.files[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    const ok = store.importSave(reader.result)
    if (ok) {
      showMsg('导入成功！游戏将重新加载...')
      setTimeout(() => { store.navigateTo('game') }, 500)
    } else {
      showMsg('导入失败，请检查文件格式', true)
    }
  }
  reader.readAsText(file)
  e.target.value = ''
}

function formatDate(ts) {
  if (!ts) return ''
  return new Date(ts).toLocaleString('zh-CN')
}

onMounted(() => {
  refreshSaves()
})
</script>

<style scoped>
.save-actions {
  display: flex; gap: 8px; flex-wrap: wrap;
}
.save-btn {
  padding: 8px 16px;
  background: rgba(212,168,83,0.1);
  border: 1px solid rgba(212,168,83,0.2);
  border-radius: 6px;
  color: #d4a853; font-size: 12px; cursor: pointer;
  display: flex; align-items: center; gap: 6px;
  transition: all 0.2s;
}
.save-btn:hover { border-color: rgba(212,168,83,0.4); background: rgba(212,168,83,0.15); }
.save-btn.export { color: #60a5fa; border-color: rgba(96,165,250,0.2); }
.save-btn.import { color: #4ade80; border-color: rgba(74,222,128,0.2); }

.divider { height: 1px; background: rgba(212,168,83,0.1); margin: 16px 0; }

.section-title { font-size: 14px; color: #d4a853; margin-bottom: 10px; }

.save-list { display: flex; flex-direction: column; gap: 6px; max-height: 260px; overflow-y: auto; }
.custom-scroll::-webkit-scrollbar { width: 4px; }
.custom-scroll::-webkit-scrollbar-thumb { background: rgba(212,168,83,0.2); border-radius: 2px; }

.save-item {
  display: flex; justify-content: space-between; align-items: center;
  padding: 10px 12px;
  background: rgba(0,0,0,0.2);
  border: 1px solid rgba(212,168,83,0.1);
  border-radius: 6px;
}
.save-item:hover { border-color: rgba(212,168,83,0.2); }

.save-info { display: flex; flex-direction: column; gap: 2px; }
.save-name { font-size: 13px; color: #e0d5c0; font-weight: 500; }
.save-meta { font-size: 11px; color: rgba(184,168,144,0.5); }
.save-time { font-size: 10px; color: rgba(184,168,144,0.3); }

.save-item-actions { display: flex; gap: 4px; }
.item-btn {
  width: 30px; height: 30px;
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 4px;
  color: rgba(184,168,144,0.5);
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; font-size: 11px;
}
.item-btn:hover { border-color: rgba(255,255,255,0.2); color: #fff; }
.item-btn.load:hover { color: #4ade80; border-color: rgba(74,222,128,0.3); }
.item-btn.delete:hover { color: #ef4444; border-color: rgba(239,68,68,0.3); }

.no-saves {
  text-align: center; padding: 24px;
  color: rgba(184,168,144,0.3); font-size: 12px;
}
.no-saves i { font-size: 24px; display: block; margin-bottom: 8px; }

.save-msg {
  margin-top: 10px; padding: 8px 12px;
  background: rgba(74,222,128,0.1);
  border: 1px solid rgba(74,222,128,0.2);
  border-radius: 6px; color: #4ade80; font-size: 12px;
}
.save-msg.error { background: rgba(239,68,68,0.1); border-color: rgba(239,68,68,0.2); color: #ef4444; }
</style>
