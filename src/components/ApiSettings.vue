<template>
  <div class="api-settings">
    <!-- 子系统标签 -->
    <div class="sub-tabs">
      <button v-for="tab in subTabs" :key="tab.id" class="sub-tab" :class="{ active: activeSub === tab.id }" @click="activeSub = tab.id">
        <i :class="'fas ' + tab.icon"></i> {{ tab.label }}
        <span v-if="tab.id !== 'main' && getConfig(tab.id).enabled" class="tab-badge on">ON</span>
      </button>
    </div>

    <!-- ========== 主API ========== -->
    <div v-show="activeSub === 'main'" class="tab-body custom-scroll">
      <!-- 基础配置 -->
      <div class="setting-group">
        <h3><i class="fas fa-link"></i> 连接配置</h3>
        <div class="form-row">
          <label>API 端点</label>
          <input v-model="store.apiConfig.endpoint" class="form-input" placeholder="https://api.openai.com/v1/chat/completions" />
        </div>
        <div class="form-row">
          <label>API 密钥</label>
          <div class="password-row">
            <input v-model="store.apiConfig.apiKey" :type="showKey ? 'text' : 'password'" class="form-input" placeholder="sk-..." />
            <button class="toggle-vis" @click="showKey = !showKey"><i :class="showKey ? 'fas fa-eye-slash' : 'fas fa-eye'"></i></button>
          </div>
        </div>
        <div class="form-row">
          <label>模型名称</label>
          <div class="model-input-row">
            <input v-model="store.apiConfig.model" class="form-input" placeholder="输入或点击获取" />
            <button class="fetch-btn" @click="fetchModels('main')" :disabled="fetchingMain">
              <i :class="fetchingMain ? 'fas fa-spinner fa-spin' : 'fas fa-cloud-download-alt'"></i> 获取
            </button>
          </div>
          <div v-if="mainModels.length > 0" class="model-list custom-scroll">
            <div v-for="m in mainModels" :key="m.id" class="model-item" :class="{ active: store.apiConfig.model === m.id }" @click="store.apiConfig.model = m.id">
              <span class="model-id">{{ m.id }}</span>
              <i v-if="store.apiConfig.model === m.id" class="fas fa-check model-check"></i>
            </div>
          </div>
        </div>
      </div>

      <!-- 采样参数 -->
      <div class="setting-group">
        <h3><i class="fas fa-sliders-h"></i> 采样参数 <span class="hint">（开关控制是否传入API）</span></h3>

        <div class="param-row" :class="{ 'param-disabled': !store.enabledApiParams.temperature }">
          <span class="param-switch" :class="{ on: store.enabledApiParams.temperature }" @click="store.enabledApiParams.temperature = !store.enabledApiParams.temperature">
            <i :class="store.enabledApiParams.temperature ? 'fas fa-toggle-on' : 'fas fa-toggle-off'"></i>
          </span>
          <div class="param-label-area"><span class="param-label-text">Temperature</span></div>
          <div class="param-control">
            <input type="range" min="0" max="2" step="0.05" v-model.number="store.apiConfig.temperature" class="form-range" />
            <span class="param-val">{{ store.apiConfig.temperature.toFixed(2) }}</span>
          </div>
        </div>

        <div class="param-row" :class="{ 'param-disabled': !store.enabledApiParams.maxTokens }">
          <span class="param-switch" :class="{ on: store.enabledApiParams.maxTokens }" @click="store.enabledApiParams.maxTokens = !store.enabledApiParams.maxTokens">
            <i :class="store.enabledApiParams.maxTokens ? 'fas fa-toggle-on' : 'fas fa-toggle-off'"></i>
          </span>
          <div class="param-label-area"><span class="param-label-text">Max Tokens</span></div>
          <div class="param-control">
            <input type="number" v-model.number="store.apiConfig.maxTokens" class="form-input xs" min="100" max="128000" />
          </div>
        </div>

        <div class="param-row" :class="{ 'param-disabled': !store.enabledApiParams.topP }">
          <span class="param-switch" :class="{ on: store.enabledApiParams.topP }" @click="store.enabledApiParams.topP = !store.enabledApiParams.topP">
            <i :class="store.enabledApiParams.topP ? 'fas fa-toggle-on' : 'fas fa-toggle-off'"></i>
          </span>
          <div class="param-label-area"><span class="param-label-text">Top P</span><span class="param-desc-text">核采样，限制候选token概率</span></div>
          <div class="param-control">
            <input type="range" min="0" max="1" step="0.05" v-model.number="store.apiConfig.topP" class="form-range" />
            <span class="param-val">{{ store.apiConfig.topP.toFixed(2) }}</span>
          </div>
        </div>

        <div class="param-row" :class="{ 'param-disabled': !store.enabledApiParams.topK }">
          <span class="param-switch" :class="{ on: store.enabledApiParams.topK }" @click="store.enabledApiParams.topK = !store.enabledApiParams.topK">
            <i :class="store.enabledApiParams.topK ? 'fas fa-toggle-on' : 'fas fa-toggle-off'"></i>
          </span>
          <div class="param-label-area"><span class="param-label-text">Top K</span><span class="param-desc-text">限制采样池大小</span></div>
          <div class="param-control">
            <input type="number" v-model.number="store.apiConfig.topK" class="form-input xs" min="1" max="200" />
          </div>
        </div>

        <div class="param-row" :class="{ 'param-disabled': !store.enabledApiParams.topA }">
          <span class="param-switch" :class="{ on: store.enabledApiParams.topA }" @click="store.enabledApiParams.topA = !store.enabledApiParams.topA">
            <i :class="store.enabledApiParams.topA ? 'fas fa-toggle-on' : 'fas fa-toggle-off'"></i>
          </span>
          <div class="param-label-area"><span class="param-label-text">Top A</span><span class="param-desc-text">动态调整采样池</span></div>
          <div class="param-control">
            <input type="range" min="0" max="2" step="0.05" v-model.number="store.apiConfig.topA" class="form-range" />
            <span class="param-val">{{ store.apiConfig.topA.toFixed(2) }}</span>
          </div>
        </div>

        <div class="param-row" :class="{ 'param-disabled': !store.enabledApiParams.minP }">
          <span class="param-switch" :class="{ on: store.enabledApiParams.minP }" @click="store.enabledApiParams.minP = !store.enabledApiParams.minP">
            <i :class="store.enabledApiParams.minP ? 'fas fa-toggle-on' : 'fas fa-toggle-off'"></i>
          </span>
          <div class="param-label-area"><span class="param-label-text">Min P</span><span class="param-desc-text">最低概率阈值</span></div>
          <div class="param-control">
            <input type="range" min="0" max="1" step="0.05" v-model.number="store.apiConfig.minP" class="form-range" />
            <span class="param-val">{{ store.apiConfig.minP.toFixed(2) }}</span>
          </div>
        </div>

        <div class="param-row" :class="{ 'param-disabled': !store.enabledApiParams.repetitionPenalty }">
          <span class="param-switch" :class="{ on: store.enabledApiParams.repetitionPenalty }" @click="store.enabledApiParams.repetitionPenalty = !store.enabledApiParams.repetitionPenalty">
            <i :class="store.enabledApiParams.repetitionPenalty ? 'fas fa-toggle-on' : 'fas fa-toggle-off'"></i>
          </span>
          <div class="param-label-area"><span class="param-label-text">Repetition Penalty</span><span class="param-desc-text">惩罚重复，1=不惩罚</span></div>
          <div class="param-control">
            <input type="range" min="1" max="2" step="0.05" v-model.number="store.apiConfig.repetitionPenalty" class="form-range" />
            <span class="param-val">{{ store.apiConfig.repetitionPenalty.toFixed(2) }}</span>
          </div>
        </div>

        <div class="param-row" :class="{ 'param-disabled': !store.enabledApiParams.frequencyPenalty }">
          <span class="param-switch" :class="{ on: store.enabledApiParams.frequencyPenalty }" @click="store.enabledApiParams.frequencyPenalty = !store.enabledApiParams.frequencyPenalty">
            <i :class="store.enabledApiParams.frequencyPenalty ? 'fas fa-toggle-on' : 'fas fa-toggle-off'"></i>
          </span>
          <div class="param-label-area"><span class="param-label-text">Frequency Penalty</span><span class="param-desc-text">频率惩罚，-2到2</span></div>
          <div class="param-control">
            <input type="range" min="-2" max="2" step="0.1" v-model.number="store.apiConfig.frequencyPenalty" class="form-range" />
            <span class="param-val">{{ store.apiConfig.frequencyPenalty.toFixed(1) }}</span>
          </div>
        </div>

        <div class="param-row" :class="{ 'param-disabled': !store.enabledApiParams.presencePenalty }">
          <span class="param-switch" :class="{ on: store.enabledApiParams.presencePenalty }" @click="store.enabledApiParams.presencePenalty = !store.enabledApiParams.presencePenalty">
            <i :class="store.enabledApiParams.presencePenalty ? 'fas fa-toggle-on' : 'fas fa-toggle-off'"></i>
          </span>
          <div class="param-label-area"><span class="param-label-text">Presence Penalty</span><span class="param-desc-text">存在惩罚，-2到2</span></div>
          <div class="param-control">
            <input type="range" min="-2" max="2" step="0.1" v-model.number="store.apiConfig.presencePenalty" class="form-range" />
            <span class="param-val">{{ store.apiConfig.presencePenalty.toFixed(1) }}</span>
          </div>
        </div>

        <div class="param-row" :class="{ 'param-disabled': !store.enabledApiParams.seed }">
          <span class="param-switch" :class="{ on: store.enabledApiParams.seed }" @click="store.enabledApiParams.seed = !store.enabledApiParams.seed">
            <i :class="store.enabledApiParams.seed ? 'fas fa-toggle-on' : 'fas fa-toggle-off'"></i>
          </span>
          <div class="param-label-area"><span class="param-label-text">Seed</span><span class="param-desc-text">随机种子，固定输出</span></div>
          <div class="param-control">
            <input type="number" v-model.number="store.apiConfig.seed" class="form-input xs" placeholder="随机" />
          </div>
        </div>

        <div class="param-row" :class="{ 'param-disabled': !store.enabledApiParams.stop }">
          <span class="param-switch" :class="{ on: store.enabledApiParams.stop }" @click="store.enabledApiParams.stop = !store.enabledApiParams.stop">
            <i :class="store.enabledApiParams.stop ? 'fas fa-toggle-on' : 'fas fa-toggle-off'"></i>
          </span>
          <div class="param-label-area"><span class="param-label-text">Stop</span><span class="param-desc-text">停止序列</span></div>
          <div class="param-control">
            <input v-model="stopStr" class="form-input" placeholder="逗号分隔" @change="store.apiConfig.stop = stopStr.split(',').map(s=>s.trim()).filter(Boolean)" />
          </div>
        </div>
      </div>

      <!-- 系统提示词 -->
      <div class="setting-group">
        <h3><i class="fas fa-scroll"></i> 系统提示词</h3>
        <textarea v-model="store.apiConfig.systemPrompt" class="form-textarea" rows="4" placeholder="留空使用默认提示词..."></textarea>
      </div>
    </div>

    <!-- ========== 变量API ========== -->
    <div v-show="activeSub === 'variable'" class="tab-body custom-scroll">
      <div class="setting-group">
        <div class="section-top">
          <h3><i class="fas fa-database"></i> 变量系统API</h3>
          <label class="toggle-row">
            <span>{{ store.variableApiConfig.enabled ? '已启用' : '已禁用' }}</span>
            <label class="toggle"><input type="checkbox" v-model="store.variableApiConfig.enabled" /><span class="toggle-slider"></span></label>
          </label>
        </div>
        <p class="group-desc">独立API追踪变量。留空则复用主API配置。</p>
        <div class="form-row"><label>端点 <span class="optional">(留空=复用主API)</span></label><input v-model="store.variableApiConfig.endpoint" class="form-input" placeholder="复用主API端点" /></div>
        <div class="form-row"><label>密钥 <span class="optional">(留空=复用主API)</span></label><input v-model="store.variableApiConfig.apiKey" :type="showVarKey ? 'text' : 'password'" class="form-input" placeholder="复用主API密钥" /></div>
        <div class="form-row"><label>模型 <span class="optional">(留空=复用主API)</span></label><input v-model="store.variableApiConfig.model" class="form-input" placeholder="复用主API模型" /></div>
        <div class="params-row">
          <div class="form-row half"><label>温度</label><input type="range" min="0" max="2" step="0.05" v-model.number="store.variableApiConfig.temperature" class="form-range" /><span class="param-val sm">{{ store.variableApiConfig.temperature.toFixed(2) }}</span></div>
          <div class="form-row half"><label>Max Tokens</label><input type="number" v-model.number="store.variableApiConfig.maxTokens" class="form-input" min="100" max="32000" /></div>
        </div>
      </div>
    </div>

    <!-- ========== 记忆API ========== -->
    <div v-show="activeSub === 'memory'" class="tab-body custom-scroll">
      <div class="setting-group">
        <div class="section-top">
          <h3><i class="fas fa-brain"></i> 记忆系统API</h3>
          <label class="toggle-row">
            <span>{{ store.memoryApiConfig.enabled ? '已启用' : '已禁用' }}</span>
            <label class="toggle"><input type="checkbox" v-model="store.memoryApiConfig.enabled" /><span class="toggle-slider"></span></label>
          </label>
        </div>
        <p class="group-desc">独立API管理记忆。留空则复用主API配置。</p>
        <div class="form-row"><label>端点 <span class="optional">(留空=复用主API)</span></label><input v-model="store.memoryApiConfig.endpoint" class="form-input" placeholder="复用主API端点" /></div>
        <div class="form-row"><label>密钥 <span class="optional">(留空=复用主API)</span></label><input v-model="store.memoryApiConfig.apiKey" :type="showMemKey ? 'text' : 'password'" class="form-input" placeholder="复用主API密钥" /></div>
        <div class="form-row"><label>模型 <span class="optional">(留空=复用主API)</span></label><input v-model="store.memoryApiConfig.model" class="form-input" placeholder="复用主API模型" /></div>
        <div class="params-row">
          <div class="form-row half"><label>温度</label><input type="range" min="0" max="2" step="0.05" v-model.number="store.memoryApiConfig.temperature" class="form-range" /><span class="param-val sm">{{ store.memoryApiConfig.temperature.toFixed(2) }}</span></div>
          <div class="form-row half"><label>Max Tokens</label><input type="number" v-model.number="store.memoryApiConfig.maxTokens" class="form-input" min="100" max="32000" /></div>
        </div>
      </div>
    </div>

    <!-- 操作 -->
    <div class="action-row">
      <button class="btn-test" @click="testConnection" :disabled="testing">
        <i :class="testing ? 'fas fa-spinner fa-spin' : 'fas fa-vial'"></i> 测试连接
      </button>
      <button class="btn-save" @click="saveConfig">
        <i class="fas fa-save"></i> 保存配置
      </button>
      <span v-if="saveMsg" class="save-msg" :class="{ ok: saveOk, err: !saveOk }">{{ saveMsg }}</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useGameStore } from '../stores/gameStore.js'
import { testApiConnection } from '../utils/api.js'
import { dbSet } from '../utils/db.js'

const store = useGameStore()

const activeSub = ref('main')
const subTabs = [
  { id: 'main', label: '主叙事', icon: 'fa-comments' },
  { id: 'variable', label: '变量', icon: 'fa-database' },
  { id: 'memory', label: '记忆', icon: 'fa-brain' }
]

const showKey = ref(false); const showVarKey = ref(false); const showMemKey = ref(false)
const testing = ref(false); const testResult = ref(''); const testOk = ref(false)
const saveMsg = ref(''); const saveOk = ref(false)
const fetchingMain = ref(false); const mainModels = ref([])

const stopStr = ref((store.apiConfig.stop || []).join(', '))

function getConfig(s) {
  if (s === 'variable') return store.variableApiConfig
  if (s === 'memory') return store.memoryApiConfig
  return store.apiConfig
}

async function fetchModels() {
  if (!store.apiConfig.apiKey) return
  fetchingMain.value = true; mainModels.value = []
  try {
    let base = store.apiConfig.endpoint.replace(/\/chat\/completions\/?$/, '').replace(/\/+$/, '')
    const url = base.endsWith('/v1') ? base + '/models' : base + '/v1/models'
    const r = await fetch(url, { headers: { 'Authorization': `Bearer ${store.apiConfig.apiKey}` } })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    const d = await r.json()
    mainModels.value = (d.data || []).filter(m => m.id).sort((a, b) => {
      const ac = /gpt|claude|deepseek|gemini|qwen|glm/i.test(a.id)
      const bc = /gpt|claude|deepseek|gemini|qwen|glm/i.test(b.id)
      return ac === bc ? a.id.localeCompare(b.id) : ac ? -1 : 1
    })
  } catch (e) { /* silently fail */ }
  finally { fetchingMain.value = false }
}

async function saveConfig() {
  try {
    await dbSet('api_config', JSON.parse(JSON.stringify(store.apiConfig)))
    await dbSet('enabled_api_params', JSON.parse(JSON.stringify(store.enabledApiParams)))
    await dbSet('variable_api_config', JSON.parse(JSON.stringify(store.variableApiConfig)))
    await dbSet('memory_api_config', JSON.parse(JSON.stringify(store.memoryApiConfig)))
    saveMsg.value = '配置已保存'; saveOk.value = true
    setTimeout(() => { saveMsg.value = '' }, 2000)
  } catch (e) {
    saveMsg.value = '保存失败'; saveOk.value = false
  }
}

async function testConnection() {
  const cfg = activeSub.value === 'main' ? store.apiConfig : store.resolveApiConfig(activeSub.value)
  if (!cfg.apiKey) { testResult.value = '请先输入API密钥'; testOk.value = false; return }
  if (!cfg.model) { testResult.value = '请先选择模型'; testOk.value = false; return }
  testing.value = true; testResult.value = ''
  try {
    await testApiConnection({ endpoint: cfg.endpoint || store.apiConfig.endpoint, apiKey: cfg.apiKey, model: cfg.model })
    testResult.value = `[${activeSub.value}] 连接成功`
    testOk.value = true
  } catch (err) {
    testResult.value = `[${activeSub.value}] 失败: ${err.message}`
    testOk.value = false
  } finally { testing.value = false }
}
</script>

<style scoped>
.sub-tabs { display: flex; gap: 6px; margin-bottom: 14px; border-bottom: 1px solid rgba(212,168,83,0.1); padding-bottom: 10px; }
.sub-tab { padding: 7px 14px; border: 1px solid rgba(212,168,83,0.15); border-radius: 6px; background: transparent; color: rgba(184,168,144,0.5); font-size: 12px; cursor: pointer; display: flex; align-items: center; gap: 6px; transition: all 0.2s; }
.sub-tab:hover { color: #d4a853; border-color: rgba(212,168,83,0.3); }
.sub-tab.active { color: #ffd700; border-color: #d4a853; background: rgba(212,168,83,0.08); }
.tab-badge { font-size: 9px; padding: 1px 5px; border-radius: 4px; }
.tab-badge.on { background: rgba(74,222,128,0.15); color: #4ade80; }
.tab-body { max-height: 380px; overflow-y: auto; padding-right: 4px; }
.custom-scroll::-webkit-scrollbar { width: 4px; }
.custom-scroll::-webkit-scrollbar-thumb { background: rgba(212,168,83,0.15); border-radius: 2px; }

.setting-group { margin-bottom: 18px; }
.setting-group h3 { font-size: 13px; color: #d4a853; margin-bottom: 8px; display: flex; align-items: center; gap: 6px; }
.hint { font-size: 10px; color: rgba(184,168,144,0.3); font-weight: 400; }
.group-desc { font-size: 10px; color: rgba(184,168,144,0.4); margin-bottom: 10px; }
.section-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
.toggle-row { display: flex; align-items: center; gap: 8px; font-size: 11px; color: rgba(184,168,144,0.5); }

.form-row { margin-bottom: 10px; }
.form-row label { display: block; font-size: 11px; color: rgba(184,168,144,0.7); margin-bottom: 3px; }
.form-row.half { flex: 1; }
.optional { font-size: 9px; color: rgba(184,168,144,0.3); font-weight: 400; }
.form-input { width: 100%; padding: 7px 10px; background: rgba(0,0,0,0.3); border: 1px solid rgba(212,168,83,0.2); border-radius: 5px; color: #e0d5c0; font-size: 12px; font-family: inherit; outline: none; }
.form-input:focus { border-color: rgba(212,168,83,0.5); }
.form-input.xs { width: 80px; }
.form-textarea { width: 100%; padding: 8px; background: rgba(0,0,0,0.3); border: 1px solid rgba(212,168,83,0.2); border-radius: 5px; color: #e0d5c0; font-size: 12px; resize: vertical; outline: none; }
.form-range { width: 100%; accent-color: #d4a853; }
.password-row { display: flex; gap: 5px; } .password-row .form-input { flex: 1; }
.toggle-vis { width: 34px; border: 1px solid rgba(212,168,83,0.2); border-radius: 5px; background: rgba(0,0,0,0.3); color: rgba(184,168,144,0.5); cursor: pointer; display: flex; align-items: center; justify-content: center; }
.toggle-vis:hover { color: #d4a853; }
.model-input-row { display: flex; gap: 6px; } .model-input-row .form-input { flex: 1; }
.fetch-btn { padding: 6px 12px; font-size: 11px; background: rgba(96,165,250,0.1); border: 1px solid rgba(96,165,250,0.2); border-radius: 5px; color: #60a5fa; cursor: pointer; display: flex; align-items: center; gap: 4px; white-space: nowrap; }
.fetch-btn:hover:not(:disabled) { background: rgba(96,165,250,0.18); }
.model-list { max-height: 130px; overflow-y: auto; border: 1px solid rgba(212,168,83,0.12); border-radius: 5px; margin-top: 4px; }
.model-item { display: flex; align-items: center; gap: 8px; padding: 5px 10px; cursor: pointer; font-size: 11px; border-bottom: 1px solid rgba(255,255,255,0.02); }
.model-item:hover { background: rgba(212,168,83,0.04); }
.model-item.active { background: rgba(212,168,83,0.08); }
.model-id { color: #e0d5c0; font-family: 'Consolas', monospace; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.model-check { color: #4ade80; font-size: 10px; }
.params-row { display: flex; gap: 12px; }
.param-val { font-size: 12px; color: #ffd700; font-weight: 600; min-width: 36px; text-align: center; }
.param-val.sm { font-size: 10px; }

/* 参数行组件样式 */
.param-row-inner { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; padding: 6px 8px; background: rgba(0,0,0,0.12); border-radius: 5px; border: 1px solid rgba(255,255,255,0.03); }
.param-switch { flex-shrink: 0; cursor: pointer; font-size: 15px; transition: color 0.2s; color: rgba(255,255,255,0.2); }
.param-switch.on { color: #4ade80; }
.param-label-area { flex-shrink: 0; width: 130px; }
.param-label-text { font-size: 11px; color: rgba(184,168,144,0.7); font-weight: 500; }
.param-desc-text { font-size: 9px; color: rgba(184,168,144,0.3); display: block; }
.param-control { flex: 1; display: flex; align-items: center; gap: 6px; }
.param-control :deep(.form-range) { flex: 1; }
.param-control :deep(.form-input.xs) { width: 70px; flex-shrink: 0; }
.param-disabled .param-control { opacity: 0.3; pointer-events: none; }
.param-disabled .param-label-text { color: rgba(184,168,144,0.3); }

.toggle { position: relative; display: inline-block; width: 38px; height: 20px; }
.toggle input { opacity: 0; width: 0; height: 0; }
.toggle-slider { position: absolute; inset: 0; background: rgba(0,0,0,0.4); border: 1px solid rgba(212,168,83,0.2); border-radius: 20px; cursor: pointer; transition: all 0.3s; }
.toggle-slider::before { content: ''; position: absolute; left: 2px; top: 1px; width: 16px; height: 16px; background: #d4a853; border-radius: 50%; transition: transform 0.3s; }
.toggle input:checked + .toggle-slider { background: rgba(212,168,83,0.2); border-color: #d4a853; }
.toggle input:checked + .toggle-slider::before { transform: translateX(16px); }

.action-row { display: flex; align-items: center; gap: 12px; margin-top: 10px; padding-top: 12px; border-top: 1px solid rgba(212,168,83,0.1); }
.btn-test { padding: 7px 18px; background: rgba(212,168,83,0.12); border: 1px solid rgba(212,168,83,0.25); border-radius: 5px; color: #d4a853; font-size: 12px; cursor: pointer; display: flex; align-items: center; gap: 6px; }
.btn-test:hover:not(:disabled) { border-color: #d4a853; background: rgba(212,168,83,0.2); }
.btn-save {
  padding: 7px 18px; background: rgba(74,222,128,0.12);
  border: 1px solid rgba(74,222,128,0.25); border-radius: 5px;
  color: #4ade80; font-size: 12px; cursor: pointer;
  display: flex; align-items: center; gap: 6px;
}
.btn-save:hover { background: rgba(74,222,128,0.2); border-color: #4ade80; }
.save-msg { font-size: 11px; } .save-msg.ok { color: #4ade80; } .save-msg.err { color: #ef4444; }
.test-result { font-size: 11px; } .test-result.success { color: #4ade80; } .test-result.fail { color: #ef4444; }
</style>
