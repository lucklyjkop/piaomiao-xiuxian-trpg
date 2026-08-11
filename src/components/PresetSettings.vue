<template>
  <div class="preset-settings">
    <div class="preset-list-section">
      <div class="section-header">
        <h3><i class="fas fa-sliders-h"></i> 预设管理</h3>
        <div class="header-actions">
          <button class="action-btn" @click="createPreset"><i class="fas fa-plus"></i> 新建</button>
          <label class="action-btn"><i class="fas fa-file-import"></i> 导入<input type="file" accept=".json" @change="importPreset" hidden /></label>
        </div>
      </div>

      <div class="preset-list custom-scroll">
        <div v-for="pack in store.presetPacks" :key="pack.id" class="preset-item"
          :class="{ active: store.activePresetId === pack.id }">
          <div class="preset-main" @click="selectPreset(pack)">
            <span class="preset-active-btn" @click.stop="store.setActivePreset(store.activePresetId === pack.id ? null : pack.id)">
              <i :class="store.activePresetId === pack.id ? 'fas fa-dot-circle' : 'far fa-circle'"
                :style="{ color: store.activePresetId === pack.id ? '#4ade80' : 'rgba(255,255,255,0.3)' }"></i>
            </span>
            <span class="preset-name">{{ pack.name }}</span>
            <span v-if="pack.builtin" class="builtin-badge">内置</span>
          </div>
          <div class="preset-actions">
            <button class="mini-btn" @click="exportPreset(pack)" title="导出"><i class="fas fa-download"></i></button>
            <button v-if="!pack.builtin" class="mini-btn danger" @click="store.deletePresetPack(pack.id)" title="删除"><i class="fas fa-trash"></i></button>
          </div>
        </div>
      </div>
    </div>

    <!-- 预设详情编辑 -->
    <div v-if="editingPreset" class="preset-detail">
      <h4><i class="fas fa-edit"></i> 编辑: {{ editingPreset.name }}</h4>

      <div class="detail-section">
        <h5>模型参数</h5>
        <div class="params-grid">
          <div class="param-row">
            <label>Temperature</label>
            <input type="range" min="0" max="2" step="0.05" v-model.number="editingPreset.parameters.temperature" />
            <span class="param-val">{{ editingPreset.parameters.temperature?.toFixed(2) }}</span>
          </div>
          <div class="param-row">
            <label>Top P</label>
            <input type="range" min="0" max="1" step="0.05" v-model.number="editingPreset.parameters.top_p" />
            <span class="param-val">{{ editingPreset.parameters.top_p?.toFixed(2) }}</span>
          </div>
          <div class="param-row">
            <label>Max Tokens</label>
            <input type="number" v-model.number="editingPreset.parameters.max_tokens" class="form-input xs" />
          </div>
          <div class="param-row">
            <label>Context Size</label>
            <input type="number" v-model.number="editingPreset.parameters.max_context" class="form-input xs" />
          </div>
        </div>
      </div>

      <div class="detail-section">
        <h5>系统提示词 (Prompts)</h5>
        <button class="action-btn sm" @click="addPrompt"><i class="fas fa-plus"></i> 添加提示词</button>
        <div class="prompt-list">
          <div v-for="(prompt, idx) in editingPreset.prompts" :key="idx" class="prompt-card">
            <div class="prompt-header">
              <input v-model="prompt.name" class="form-input sm" placeholder="名称" style="flex:1" />
              <select v-model="prompt.role" class="form-input sm" style="width:90px">
                <option value="system">System</option>
                <option value="user">User</option>
                <option value="assistant">Assistant</option>
              </select>
              <button class="mini-btn danger" @click="editingPreset.prompts.splice(idx,1)"><i class="fas fa-times"></i></button>
            </div>
            <textarea v-model="prompt.content" class="form-textarea sm" rows="5" placeholder="提示词内容..."></textarea>
            <div class="prompt-footer">
              <label class="checkbox-label"><input type="checkbox" v-model="prompt.enabled" /><span>启用</span></label>
              <label>深度</label>
              <input type="number" v-model.number="prompt.injection_depth" class="form-input xs" />
            </div>
          </div>
        </div>
      </div>

      <button class="save-btn" @click="saveCurrentPreset"><i class="fas fa-save"></i> 保存预设</button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useGameStore } from '../stores/gameStore.js'

const store = useGameStore()
const editingPreset = ref(null)

function createPreset() {
  const pack = {
    id: 'preset_' + Date.now(),
    name: '新预设',
    parameters: { temperature: 0.8, top_p: 0.9, max_tokens: 4096, max_context: 8192 },
    prompts: [{ name: '主提示词', role: 'system', content: '', enabled: true, injection_depth: 4 }],
    regex_scripts: []
  }
  store.savePresetPack(pack)
  editingPreset.value = pack
}

function selectPreset(pack) {
  editingPreset.value = { ...pack, parameters: { ...pack.parameters }, prompts: [...pack.prompts] }
}

function addPrompt() {
  if (!editingPreset.value) return
  editingPreset.value.prompts.push({ name: '', role: 'system', content: '', enabled: true, injection_depth: 4 })
}

function saveCurrentPreset() {
  if (!editingPreset.value) return
  store.savePresetPack(JSON.parse(JSON.stringify(editingPreset.value)))
}

function exportPreset(pack) {
  const json = JSON.stringify(pack, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = `${pack.name}.json`; a.click()
  URL.revokeObjectURL(url)
}

function importPreset(e) {
  const file = e.target.files[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result)
      const pack = {
        id: data.id || 'preset_import_' + Date.now(),
        name: data.name || '导入预设',
        parameters: {
          temperature: data.temperature ?? 0.8,
          top_p: data.top_p ?? 0.9,
          max_tokens: data.openai_max_tokens || data.max_tokens || 4096,
          max_context: data.openai_max_context || data.context_length || 8192,
          frequency_penalty: data.frequency_penalty ?? 0,
          presence_penalty: data.presence_penalty ?? 0
        },
        prompts: (data.prompts || []).map(p => ({
          name: p.name || '', role: p.role || 'system',
          content: p.content || '', enabled: p.enabled !== false,
          injection_position: p.injection_position || 0,
          injection_depth: p.injection_depth || 4
        })),
        regex_scripts: []
      }
      store.savePresetPack(pack)
      editingPreset.value = pack
    } catch (err) { /* ignore */ }
  }
  reader.readAsText(file)
  e.target.value = ''
}
</script>

<style scoped>
.preset-settings { display: flex; gap: 16px; height: 400px; }
.preset-list-section { width: 220px; flex-shrink: 0; display: flex; flex-direction: column; }
.section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.section-header h3 { font-size: 14px; color: #d4a853; display: flex; align-items: center; gap: 6px; }
.header-actions { display: flex; gap: 4px; }
.action-btn { padding: 4px 10px; font-size: 11px; background: rgba(212,168,83,0.1); border: 1px solid rgba(212,168,83,0.2); border-radius: 4px; color: #d4a853; cursor: pointer; display: flex; align-items: center; gap: 4px; }
.action-btn:hover { border-color: rgba(212,168,83,0.4); background: rgba(212,168,83,0.15); }
.action-btn.sm { font-size: 10px; padding: 3px 8px; }
.preset-list { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 3px; }
.custom-scroll::-webkit-scrollbar { width: 4px; }
.custom-scroll::-webkit-scrollbar-thumb { background: rgba(212,168,83,0.2); border-radius: 2px; }
.preset-item { display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; background: rgba(0,0,0,0.2); border: 1px solid rgba(212,168,83,0.08); border-radius: 6px; cursor: pointer; }
.preset-item.active { border-color: rgba(212,168,83,0.4); background: rgba(212,168,83,0.06); }
.preset-main { display: flex; align-items: center; gap: 6px; flex: 1; min-width: 0; }
.preset-active-btn { font-size: 14px; flex-shrink: 0; }
.preset-name { font-size: 12px; color: #e0d5c0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.builtin-badge { font-size: 9px; padding: 1px 5px; background: rgba(96,165,250,0.15); color: #60a5fa; border-radius: 4px; }
.preset-actions { display: flex; gap: 2px; }
.mini-btn { width: 24px; height: 24px; border: 1px solid rgba(255,255,255,0.08); border-radius: 3px; color: rgba(184,168,144,0.4); display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 10px; }
.mini-btn:hover { border-color: rgba(255,255,255,0.2); color: #e0d5c0; }
.mini-btn.danger:hover { color: #ef4444; border-color: rgba(239,68,68,0.3); }

.preset-detail { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 14px; }
.preset-detail h4 { font-size: 14px; color: #ffd700; display: flex; align-items: center; gap: 6px; }
.detail-section { border: 1px solid rgba(212,168,83,0.1); border-radius: 6px; padding: 12px; }
.detail-section h5 { font-size: 12px; color: #d4a853; margin-bottom: 8px; }
.params-grid { display: flex; flex-direction: column; gap: 6px; }
.param-row { display: flex; align-items: center; gap: 8px; font-size: 11px; }
.param-row label { color: rgba(184,168,144,0.6); width: 90px; flex-shrink: 0; }
.param-row input[type="range"] { flex: 1; accent-color: #d4a853; }
.param-val { color: #e0d5c0; width: 40px; text-align: center; font-weight: 600; }
.prompt-list { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
.prompt-card { border: 1px solid rgba(212,168,83,0.12); border-radius: 6px; padding: 8px; }
.prompt-header { display: flex; gap: 6px; align-items: center; margin-bottom: 6px; }
.prompt-footer { display: flex; align-items: center; gap: 10px; font-size: 11px; margin-top: 6px; }
.checkbox-label { display: flex; align-items: center; gap: 4px; color: rgba(184,168,144,0.7); cursor: pointer; font-size: 11px; }
.form-input, .form-textarea { padding: 5px 8px; background: rgba(0,0,0,0.3); border: 1px solid rgba(212,168,83,0.2); border-radius: 4px; color: #e0d5c0; font-size: 12px; font-family: inherit; outline: none; width: 100%; }
.form-input:focus, .form-textarea:focus { border-color: rgba(212,168,83,0.4); }
.form-input.sm { font-size: 11px; } .form-input.xs { width: 60px; }
.form-textarea.sm { resize: vertical; line-height: 1.4; }
.save-btn { margin-top: 8px; padding: 8px 16px; background: rgba(212,168,83,0.15); border: 1px solid rgba(212,168,83,0.3); border-radius: 6px; color: #d4a853; font-size: 13px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; }
.save-btn:hover { background: rgba(212,168,83,0.25); }
</style>
