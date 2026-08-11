<template>
  <div class="worldbook-settings">
    <!-- 世界书包管理 -->
    <div class="pack-manager">
      <div class="manager-header">
        <h3><i class="fas fa-book-atlas"></i> 世界书管理</h3>
        <div class="manager-actions">
          <button class="action-btn" @click="createNewPack"><i class="fas fa-plus"></i> 新建</button>
          <label class="action-btn import-btn"><i class="fas fa-file-import"></i> 导入<input type="file" accept=".json" @change="importPack" hidden /></label>
        </div>
      </div>

      <div class="pack-list custom-scroll">
        <div v-for="pack in store.worldBookPacks" :key="pack.id" class="pack-item"
          :class="{ active: editingPack?.id === pack.id, enabled: store.activeWorldBookIds.includes(pack.id) }">
          <div class="pack-main" @click="selectPack(pack)">
            <span class="pack-toggle" @click.stop="store.toggleWorldBookActive(pack.id)">
              <i :class="store.activeWorldBookIds.includes(pack.id) ? 'fas fa-toggle-on' : 'fas fa-toggle-off'"
                :style="{ color: store.activeWorldBookIds.includes(pack.id) ? '#4ade80' : 'rgba(255,255,255,0.2)' }"></i>
            </span>
            <span class="pack-name">{{ pack.name }}</span>
            <span class="pack-count">{{ pack.entries?.length || 0 }}条</span>
            <span v-if="pack.builtin" class="builtin-badge">内置</span>
          </div>
          <div class="pack-actions">
            <button class="mini-btn" @click="exportPack(pack)" title="导出"><i class="fas fa-download"></i></button>
            <button v-if="!pack.builtin" class="mini-btn danger" @click="store.deleteWorldBookPack(pack.id)" title="删除"><i class="fas fa-trash"></i></button>
          </div>
        </div>
      </div>
    </div>

    <!-- 条目编辑器 -->
    <div v-if="editingPack" class="entry-editor">
      <div class="editor-header">
        <h4><i class="fas fa-list-ul"></i> {{ editingPack.name }} — 条目</h4>
        <button class="action-btn sm" @click="addEntry"><i class="fas fa-plus"></i> 添加条目</button>
      </div>

      <div class="entry-list custom-scroll">
        <div v-for="(entry, idx) in editingPack.entries" :key="entry.uid || idx" class="entry-card" :class="{ disabled: entry.enabled === false }">
          <div class="entry-summary" @click="toggleEntry(idx)">
            <span class="entry-toggle">
              <i :class="entry.enabled !== false ? 'fas fa-check-circle' : 'far fa-circle'"
                :style="{ color: entry.enabled !== false ? '#4ade80' : 'rgba(255,255,255,0.2)' }"
                @click.stop="entry.enabled = entry.enabled === false ? true : false"></i>
            </span>
            <span class="entry-comment">{{ entry.comment || '未命名条目' }}</span>
            <span class="entry-keys">{{ (entry.key || []).join(', ') || '常驻' }}</span>
            <i :class="expandedIdx === idx ? 'fas fa-chevron-up' : 'fas fa-chevron-down'" class="expand-icon"></i>
          </div>

          <div v-if="expandedIdx === idx" class="entry-detail">
            <div class="form-row">
              <label>名称</label>
              <input v-model="entry.comment" class="form-input sm" placeholder="条目名称" />
            </div>
            <div class="form-row">
              <label>触发关键词 (逗号分隔)</label>
              <input v-model="entry.keysStr" class="form-input sm" placeholder="留空则常驻激活"
                @change="entry.key = entry.keysStr.split(',').map(s => s.trim()).filter(Boolean)" />
            </div>
            <div class="form-row">
              <label>内容</label>
              <textarea v-model="entry.content" class="form-textarea sm" rows="4" placeholder="世界知识内容..."></textarea>
            </div>
            <div class="form-row-inline">
              <label class="checkbox-label">
                <input type="checkbox" v-model="entry.constant" />
                <span>常驻激活</span>
              </label>
              <label>顺序</label>
              <input type="number" v-model.number="entry.order" class="form-input xs" />
            </div>
            <div class="entry-actions">
              <button class="mini-btn danger" @click="removeEntry(idx)"><i class="fas fa-trash"></i> 删除</button>
            </div>
          </div>
        </div>
      </div>

      <button class="save-btn" @click="saveCurrentPack"><i class="fas fa-save"></i> 保存世界书</button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useGameStore } from '../stores/gameStore.js'

const store = useGameStore()
const editingPack = ref(null)
const expandedIdx = ref(-1)

function createNewPack() {
  const pack = {
    id: 'wb_' + Date.now(),
    name: '新世界书',
    type: 'worldbook',
    entries: []
  }
  store.saveWorldBookPack(pack)
  editingPack.value = pack
}

function selectPack(pack) {
  editingPack.value = pack
  // 确保条目有keysStr用于编辑
  pack.entries.forEach(e => {
    if (!e.keysStr) e.keysStr = (e.key || []).join(', ')
  })
}

function addEntry() {
  if (!editingPack.value) return
  editingPack.value.entries.push({
    uid: 'entry_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 6),
    comment: '', key: [], keysStr: '', content: '', enabled: true,
    constant: false, order: 100, position: 4, depth: 2
  })
}

function toggleEntry(idx) { expandedIdx.value = expandedIdx.value === idx ? -1 : idx }

function removeEntry(idx) {
  if (!editingPack.value) return
  editingPack.value.entries.splice(idx, 1)
  if (expandedIdx.value === idx) expandedIdx.value = -1
}

function saveCurrentPack() {
  if (!editingPack.value) return
  // 同步keysStr到key数组
  editingPack.value.entries.forEach(e => {
    e.key = e.keysStr ? e.keysStr.split(',').map(s => s.trim()).filter(Boolean) : []
  })
  store.saveWorldBookPack(JSON.parse(JSON.stringify(editingPack.value)))
}

function exportPack(pack) {
  const json = JSON.stringify(pack, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = `${pack.name}.json`; a.click()
  URL.revokeObjectURL(url)
}

function importPack(e) {
  const file = e.target.files[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result)
      const pack = {
        id: data.id || 'wb_import_' + Date.now(),
        name: data.name || '导入世界书',
        type: data.type || 'worldbook',
        entries: (data.entries || []).map(e => ({
          uid: e.uid || 'entry_' + Date.now().toString(36),
          comment: e.comment || e.name || '',
          key: Array.isArray(e.key) ? e.key : (e.keys || e.keywords || []),
          keysStr: Array.isArray(e.key) ? e.key.join(', ') : (e.keysStr || ''),
          content: e.content || '', enabled: e.enabled !== false && e.disable !== true,
          constant: e.constant || false, order: e.order || 100,
          position: e.position !== undefined ? e.position : 4, depth: e.depth || 2
        }))
      }
      store.saveWorldBookPack(pack)
      editingPack.value = pack
    } catch (err) { /* ignore */ }
  }
  reader.readAsText(file)
  e.target.value = ''
}
</script>

<style scoped>
.worldbook-settings { display: flex; gap: 16px; height: 400px; }
.pack-manager { width: 240px; flex-shrink: 0; display: flex; flex-direction: column; }
.manager-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.manager-header h3 { font-size: 14px; color: #d4a853; display: flex; align-items: center; gap: 6px; }
.manager-actions { display: flex; gap: 4px; }
.action-btn { padding: 4px 10px; font-size: 11px; background: rgba(212,168,83,0.1); border: 1px solid rgba(212,168,83,0.2); border-radius: 4px; color: #d4a853; cursor: pointer; display: flex; align-items: center; gap: 4px; }
.action-btn:hover { border-color: rgba(212,168,83,0.4); background: rgba(212,168,83,0.15); }
.action-btn.sm { font-size: 10px; padding: 3px 8px; }
.import-btn { cursor: pointer; }
.pack-list { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 3px; }
.custom-scroll::-webkit-scrollbar { width: 4px; }
.custom-scroll::-webkit-scrollbar-thumb { background: rgba(212,168,83,0.2); border-radius: 2px; }
.pack-item { display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; background: rgba(0,0,0,0.2); border: 1px solid rgba(212,168,83,0.08); border-radius: 6px; cursor: pointer; }
.pack-item.active { border-color: rgba(212,168,83,0.4); background: rgba(212,168,83,0.06); }
.pack-item.enabled { border-left: 3px solid #4ade80; }
.pack-main { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; }
.pack-toggle { font-size: 14px; flex-shrink: 0; }
.pack-name { font-size: 12px; color: #e0d5c0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pack-count { font-size: 10px; color: rgba(184,168,144,0.4); }
.builtin-badge { font-size: 9px; padding: 1px 5px; background: rgba(96,165,250,0.15); color: #60a5fa; border-radius: 4px; }
.pack-actions { display: flex; gap: 2px; }
.mini-btn { width: 24px; height: 24px; border: 1px solid rgba(255,255,255,0.08); border-radius: 3px; color: rgba(184,168,144,0.4); display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 10px; }
.mini-btn:hover { border-color: rgba(255,255,255,0.2); color: #e0d5c0; }
.mini-btn.danger:hover { color: #ef4444; border-color: rgba(239,68,68,0.3); }

.entry-editor { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
.editor-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.editor-header h4 { font-size: 13px; color: #d4a853; display: flex; align-items: center; gap: 6px; }
.entry-list { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 4px; }
.entry-card { border: 1px solid rgba(212,168,83,0.1); border-radius: 6px; overflow: hidden; }
.entry-card.disabled { opacity: 0.5; }
.entry-summary { display: flex; align-items: center; gap: 8px; padding: 8px 10px; cursor: pointer; font-size: 12px; }
.entry-summary:hover { background: rgba(212,168,83,0.03); }
.entry-comment { color: #e0d5c0; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.entry-keys { font-size: 10px; color: rgba(184,168,144,0.4); max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.expand-icon { color: rgba(212,168,83,0.4); font-size: 10px; }
.entry-detail { padding: 10px; border-top: 1px solid rgba(212,168,83,0.1); display: flex; flex-direction: column; gap: 8px; }
.form-row { display: flex; flex-direction: column; gap: 3px; }
.form-row label { font-size: 10px; color: rgba(184,168,144,0.5); }
.form-row-inline { display: flex; align-items: center; gap: 10px; font-size: 11px; }
.checkbox-label { display: flex; align-items: center; gap: 4px; color: rgba(184,168,144,0.7); cursor: pointer; }
.form-input, .form-textarea { padding: 5px 8px; background: rgba(0,0,0,0.3); border: 1px solid rgba(212,168,83,0.2); border-radius: 4px; color: #e0d5c0; font-size: 12px; font-family: inherit; outline: none; width: 100%; }
.form-input:focus, .form-textarea:focus { border-color: rgba(212,168,83,0.4); }
.form-input.sm { font-size: 11px; } .form-input.xs { width: 60px; }
.form-textarea.sm { resize: vertical; line-height: 1.4; }
.entry-actions { display: flex; justify-content: flex-end; }
.save-btn { margin-top: 10px; padding: 8px 16px; background: rgba(212,168,83,0.15); border: 1px solid rgba(212,168,83,0.3); border-radius: 6px; color: #d4a853; font-size: 13px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; }
.save-btn:hover { background: rgba(212,168,83,0.25); }
</style>
