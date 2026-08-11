import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { REALMS, PLANETS, SECTS, DEFAULT_WORLD_BOOK_ENTRIES } from '../data/worldData.js'
import { applyStructuredVariableUpdate } from '../composables/useVariableSystem.js'
import { BUILTIN_PRESETS } from '../data/builtinPresets.js'
import { dbSet, dbGet, dbDel, dbGetAll, dbSaveMessages, dbLoadMessages, dbSaveSnapshot, dbGetSnapshot, dbDeleteSnapshotsFrom, initDB } from '../utils/db.js'

export const useGameStore = defineStore('game', () => {
  // ============ 应用状态 ============
  const currentScreen = ref('start')
  const isInitialized = ref(false)

  // ============ API 配置 ============
  const apiConfig = ref({
    endpoint: 'https://api.openai.com/v1/chat/completions',
    apiKey: '',
    model: 'gpt-4o',
    temperature: 0.8,
    maxTokens: 4096,
    contextSize: 8192,
    // 采样参数
    topP: 0.9,
    topK: 40,
    topA: 1,
    minP: 0,
    repetitionPenalty: 1,
    frequencyPenalty: 0,
    presencePenalty: 0,
    // 其他
    seed: null,
    stop: [],
    systemPrompt: ''
  })

  // 参数开关：控制哪些参数实际发送到API
  const enabledApiParams = ref({
    temperature: true,
    maxTokens: true,
    topP: true,
    topK: false,
    topA: false,
    minP: false,
    repetitionPenalty: false,
    frequencyPenalty: false,
    presencePenalty: false,
    seed: false,
    stop: false
  })

  // 构建API请求body时，只包含启用的参数
  function buildApiRequestBody(messages, configOverride = null) {
    const cfg = configOverride || apiConfig.value
    const enabled = enabledApiParams.value
    const body = {
      model: cfg.model,
      messages
    }
    if (enabled.temperature) body.temperature = cfg.temperature
    if (enabled.maxTokens) body.max_tokens = cfg.maxTokens
    if (enabled.topP) body.top_p = cfg.topP
    if (enabled.topK) body.top_k = cfg.topK
    if (enabled.topA) body.top_a = cfg.topA
    if (enabled.minP) body.min_p = cfg.minP
    if (enabled.repetitionPenalty) body.repetition_penalty = cfg.repetitionPenalty
    if (enabled.frequencyPenalty) body.frequency_penalty = cfg.frequencyPenalty
    if (enabled.presencePenalty) body.presence_penalty = cfg.presencePenalty
    if (enabled.seed && cfg.seed !== null && cfg.seed !== undefined) body.seed = cfg.seed
    if (enabled.stop && cfg.stop?.length > 0) body.stop = cfg.stop
    return body
  }

  // ============ 独立API配置 (变量系统 & 记忆系统) ============
  const variableApiConfig = ref({
    enabled: false,
    apiKey: '',
    endpoint: '',
    model: '',
    temperature: 0.3,
    maxTokens: 2048,
    systemPrompt: ''
  })

  const memoryApiConfig = ref({
    enabled: false,
    apiKey: '',
    endpoint: '',
    model: '',
    temperature: 0.3,
    maxTokens: 2048,
    systemPrompt: ''
  })

  // 执行顺序配置
  const executionOrder = ref([
    ['main'],
    ['variable', 'memory']
  ])
  const enabledSideTasks = ref(['variable', 'memory'])

  // 解析指定系统的API配置 (优先独立配置，fallback到主配置)
  function resolveApiConfig(system) {
    if (system === 'variable' && variableApiConfig.value.enabled && variableApiConfig.value.apiKey) {
      return {
        endpoint: variableApiConfig.value.endpoint || apiConfig.value.endpoint,
        apiKey: variableApiConfig.value.apiKey,
        model: variableApiConfig.value.model || apiConfig.value.model,
        temperature: variableApiConfig.value.temperature,
        maxTokens: variableApiConfig.value.maxTokens,
        systemPrompt: variableApiConfig.value.systemPrompt
      }
    }
    if (system === 'memory' && memoryApiConfig.value.enabled && memoryApiConfig.value.apiKey) {
      return {
        endpoint: memoryApiConfig.value.endpoint || apiConfig.value.endpoint,
        apiKey: memoryApiConfig.value.apiKey,
        model: memoryApiConfig.value.model || apiConfig.value.model,
        temperature: memoryApiConfig.value.temperature,
        maxTokens: memoryApiConfig.value.maxTokens,
        systemPrompt: memoryApiConfig.value.systemPrompt
      }
    }
    // Fallback到主API配置
    return {
      endpoint: apiConfig.value.endpoint,
      apiKey: apiConfig.value.apiKey,
      model: apiConfig.value.model,
      temperature: apiConfig.value.temperature,
      maxTokens: apiConfig.value.maxTokens,
      systemPrompt: apiConfig.value.systemPrompt
    }
  }

  // 检查指定系统是否有可用的API
  function hasApiForTask(system) {
    const config = resolveApiConfig(system)
    return !!(config.apiKey && config.apiKey.trim().length > 0)
  }

  // ============ 预设系统 ============
  const presetPacks = ref([])
  const activePresetId = ref(null)
  const globalRegexScripts = ref([])
  
  const activePreset = computed(() => {
    if (!activePresetId.value) return null
    return presetPacks.value.find(p => p.id === activePresetId.value) || null
  })

  function loadPresetPacks() {
    dbGet('preset_packs').then(raw => {
      if (raw) presetPacks.value = raw
      mergeBuiltins()
    }).catch(() => { presetPacks.value = []; mergeBuiltins() })
  }
  function mergeBuiltins() {
    for (const builtin of BUILTIN_PRESETS) {
      const exists = presetPacks.value.find(p => p.id === builtin.id)
      if (!exists) {
        presetPacks.value.unshift(builtin)
      } else if (exists.builtin && (builtin.builtinVersion || '') !== (exists.builtinVersion || '')) {
        // 更新内置预设版本
        Object.assign(exists, builtin)
      }
    }
  }

  function savePresetPack(pack) {
    const idx = presetPacks.value.findIndex(p => p.id === pack.id)
    if (idx >= 0) presetPacks.value[idx] = pack
    else presetPacks.value.push(pack)
    persistPresets()
  }

  function deletePresetPack(id) {
    presetPacks.value = presetPacks.value.filter(p => p.id !== id)
    if (activePresetId.value === id) activePresetId.value = null
    persistPresets()
  }

  function setActivePreset(id) {
    activePresetId.value = id
    if (id) {
      const pack = presetPacks.value.find(p => p.id === id)
      if (pack?.parameters) applyPresetParams(pack.parameters)
    }
  }

  function applyPresetParams(params) {
    if (!params) return
    const cfg = apiConfig.value
    if (params.temperature !== undefined) cfg.temperature = params.temperature
    if (params.top_p !== undefined) cfg.topP = params.top_p
    if (params.max_tokens !== undefined) cfg.maxTokens = params.max_tokens
    if (params.max_context !== undefined) cfg.contextSize = params.max_context
    if (params.frequency_penalty !== undefined) cfg.frequencyPenalty = params.frequency_penalty
    if (params.presence_penalty !== undefined) cfg.presencePenalty = params.presence_penalty
  }

  function persistPresets() {
    dbSet('preset_packs', presetPacks.value).catch(() => {})
  }

  // ============ 世界书系统 ============
  const worldBookPacks = ref([])
  const activeWorldBookIds = ref([])

  function loadWorldBookPacks() {
    dbGet('worldbook_packs').then(raw => {
      if (raw) worldBookPacks.value = raw
      ensureDefaultWorldBook()
    }).catch(() => { worldBookPacks.value = []; ensureDefaultWorldBook() })
  }
  function ensureDefaultWorldBook() {
    if (worldBookPacks.value.length === 0) {
      worldBookPacks.value.push({
        id: 'builtin_default_worldbook',
        name: '飘渺修仙录默认世界书',
        type: 'worldbook',
        builtin: true,
        entries: JSON.parse(JSON.stringify(DEFAULT_WORLD_BOOK_ENTRIES))
      })
      activeWorldBookIds.value = ['builtin_default_worldbook']
      persistWorldBooks()
    }
  }

  function saveWorldBookPack(pack) {
    const idx = worldBookPacks.value.findIndex(p => p.id === pack.id)
    if (idx >= 0) worldBookPacks.value[idx] = pack
    else worldBookPacks.value.push(pack)
    persistWorldBooks()
  }

  function deleteWorldBookPack(id) {
    worldBookPacks.value = worldBookPacks.value.filter(p => p.id !== id)
    activeWorldBookIds.value = activeWorldBookIds.value.filter(wid => wid !== id)
    persistWorldBooks()
  }

  function toggleWorldBookActive(id) {
    const idx = activeWorldBookIds.value.indexOf(id)
    if (idx >= 0) activeWorldBookIds.value.splice(idx, 1)
    else activeWorldBookIds.value.push(id)
  }

  function persistWorldBooks() {
    dbSet('worldbook_packs', worldBookPacks.value).catch(() => {})
  }

  // 构建世界书上下文文本 (注入到AI提示词)
  function buildWorldBookContext(recentMessages = []) {
    const recentText = recentMessages.slice(-10).map(m => m.content).join('\n')
    let context = ''
    
    for (const packId of activeWorldBookIds.value) {
      const pack = worldBookPacks.value.find(p => p.id === packId)
      if (!pack || pack.type !== 'worldbook') continue
      
      const activeEntries = pack.entries.filter(e => e.enabled !== false)
      if (activeEntries.length === 0) continue
      
      // 扫描关键词匹配
      const matched = activeEntries.filter(entry => {
        if (entry.constant) return true
        const keys = entry.key || []
        if (keys.length === 0 && !entry.constant) return true
        return keys.some(k => recentText.includes(k))
      })
      
      if (matched.length > 0) {
        context += `\n【世界书】${pack.name}\n`
        for (const entry of matched) {
          context += `- ${entry.comment || ''}: ${entry.content}\n`
        }
      }
    }
    
    return context
  }

  // ============ Regex脚本系统 ============
  function loadRegexScripts() {
    dbGet('regex_scripts').then(raw => {
      if (raw) globalRegexScripts.value = raw
    }).catch(() => { globalRegexScripts.value = [] })
  }

  function saveRegexScripts() {
    dbSet('regex_scripts', globalRegexScripts.value).catch(() => {})
  }

  // 对文本应用Regex脚本
  function applyRegexScripts(text, placement = 'output') {
    let result = text
    // 全局regex
    for (const script of globalRegexScripts.value) {
      if (script.disabled) continue
      if (script.placement !== placement && script.placement !== 'both') continue
      try {
        const match = script.regex.match(/^\/(.+)\/([a-z]*)$/)
        if (match) {
          const re = new RegExp(match[1], match[2])
          result = result.replace(re, script.replacement || '')
        }
      } catch (e) { /* skip bad regex */ }
    }
    // 预设regex
    if (activePreset.value?.regex_scripts) {
      for (const script of activePreset.value.regex_scripts) {
        if (script.disabled) continue
        try {
          const pattern = script.findRegex || script.regex || ''
          const match = pattern.match(/^\/(.+)\/([a-z]*)$/)
          const re = match ? new RegExp(match[1], match[2]) : new RegExp(pattern, 'g')
          result = result.replace(re, script.replaceString || script.replacement || '')
        } catch (e) { /* skip */ }
      }
    }
    return result
  }

  // ============ 玩家数据 ============
  const player = ref({
    name: '无名修士',
    realm: 'xuanshao',
    realmIndex: 0,
    hp: 500, maxHp: 500,
    mp: 200, maxMp: 200,
    atk: 10, def: 5, spd: 5,
    exp: 0, expToNext: 1000, level: 1,
    gold: 100, spiritStones: 10,
    spiritRoot: 'gold',
    sect: null, sectName: '散修',
    planet: 'fengyuan',
    race: 'common', difficulty: 'mortal',
    strength: 5, agility: 5, intelligence: 5,
    constitution: 5, spirit: 5, luck: 5,
    availableAttributePoints: 0,
    talents: [],
    inventory: [],
    equipment: { weapon: null, armor: null, accessory: null }
  })

  // ============ 全局变量系统 ============
  const globalVariables = ref({})
  
  // 结构化变量列表 (key, value, desc, source)
  const variableList = ref([])
  
  function getVariableEntry(key) {
    return variableList.value.find(v => v.key === key)
  }
  
  function setVariableEntry(key, value, desc = '', source = 'ai') {
    const existing = variableList.value.find(v => v.key === key)
    if (existing) {
      existing.value = value
      if (desc) existing.desc = desc
    } else {
      variableList.value.push({ key, value, desc: desc || '', source })
    }
    // 同步到旧格式
    globalVariables.value[key] = value
  }
  
  function removeVariableEntry(key) {
    variableList.value = variableList.value.filter(v => v.key !== key)
    delete globalVariables.value[key]
  }
  
  // 从AI响应批量更新变量（使用结构化格式）
  function applyVariableChanges(changes) {
    applyStructuredVariableUpdate(changes)
    for (const vc of changes) {
      if (!vc.key) continue
      const existing = variableList.value.find(v => v.key === vc.key)
      let newValue = vc.value
      if (existing && vc.op === 'add' && typeof existing.value === 'number') {
        newValue = existing.value + Number(vc.value)
      } else if (existing && vc.op === 'sub' && typeof existing.value === 'number') {
        newValue = existing.value - Number(vc.value)
      }
      setVariableEntry(vc.key, newValue, vc.desc || existing?.desc || '', vc.source || 'ai')
    }
  }
  
  // ============ 记忆系统 ============
  const memories = ref([]) // 旧格式兼容
  const allMemories = ref([]) // 新格式：{id,type,title,content,keywords,layerIndex,timestamp}

  // ============ 周围人物 ============
  const surroundingNpcs = ref([])

  function setSurroundingNpcs(npcs) {
    const normalized = npcs.map(n => ({
      id: n.id || (n.name || 'npc') + '_' + Math.random().toString(36).slice(2, 7),
      name: n.name || '神秘人',
      realm: n.realm || '',
      relation: n.relation || 'neutral',
      icon: n.icon || 'cultivator',
      desc: n.desc || '',
      gender: n.gender || '',
      age: n.age || '',
      identity: n.identity || '',
      variables: n.variables || {},
      items: Array.isArray(n.items) ? n.items : []
    }))
    const newIds = new Set(normalized.map(n => n.id))
    surroundingNpcs.value = surroundingNpcs.value.filter(n => newIds.has(n.id))
    for (const npc of normalized) {
      const existing = surroundingNpcs.value.find(n => n.id === npc.id)
      if (existing) Object.assign(existing, npc)
      else surroundingNpcs.value.push(npc)
    }
  }

  function updateNpcVariable(npcId, key, value) {
    const npc = surroundingNpcs.value.find(n => n.id === npcId)
    if (npc) npc.variables[key] = value
  }

  // ============ 故事历史 ============
  const storyHistory = ref([])

  // ============ 游戏设置 ============
  const gameSettings = ref({
    fontSize: 'medium',
    autoScroll: true,
    musicVolume: 50, sfxVolume: 70,
    narrativeSpeed: 'normal'
  })

  // ============ 计算属性 ============
  const currentRealm = computed(() => REALMS[player.value.realmIndex] || REALMS[0])
  const currentPlanet = computed(() => PLANETS.find(p => p.id === player.value.planet) || PLANETS[1])
  const hpPercentage = computed(() => Math.min(100, (player.value.hp / player.value.maxHp) * 100))
  const mpPercentage = computed(() => Math.min(100, (player.value.mp / player.value.maxMp) * 100))
  const expPercentage = computed(() => Math.min(100, (player.value.exp / player.value.expToNext) * 100))

  // ============ 游戏方法 ============
  function initNewGame(difficulty, race) {
    const diff = difficulty; const rc = race
    player.value.difficulty = diff.id; player.value.race = rc.id
    player.value.availableAttributePoints = diff.attributePoints
    const baseHp = 500 * diff.hpMultiplier; const baseMp = 200 * diff.mpMultiplier
    player.value.hp = baseHp; player.value.maxHp = baseHp
    player.value.mp = baseMp; player.value.maxMp = baseMp
    player.value.gold = diff.gold + rc.bonuses.gold
    player.value.spiritStones = diff.spiritStones + rc.bonuses.spiritStones
    player.value.inventory = [
      normalizeItem({ name: rc.bonuses.talisman, type: 'talisman', rarity: 'rare', icon: 'fa-shield-halved', count: 1, desc: '出生护身之物', effect: '受到致命伤害时自动格挡一次', value: 500 }),
      normalizeItem({ name: '下品晶石', type: 'material', rarity: 'common', icon: 'fa-gem', count: player.value.spiritStones, desc: '修炼与交易的基础资源', value: 1 }),
      normalizeItem({ name: '回春丹', type: 'consumable', rarity: 'fine', icon: 'fa-pills', count: 3, desc: '恢复300点HP', effect: '恢复300点生命值', value: 50 }),
      normalizeItem({ name: '聚灵丹', type: 'consumable', rarity: 'fine', icon: 'fa-flask', count: 2, desc: '恢复150点MP', effect: '恢复150点法力值', value: 40 })
    ]
    storyHistory.value = [{
      role: 'system', content: `欢迎来到飘渺修仙录的世界！你出身${rc.name}，踏上了${diff.name}的修仙之路。`, timestamp: Date.now()
    }]
    memories.value = [{ type: 'background', content: `${rc.name}出身，${rc.desc}`, timestamp: Date.now() }]
  }

  function addMemory(type, content) {
    memories.value.push({ type, content, timestamp: Date.now() })
    if (memories.value.length > 200) memories.value = memories.value.slice(-200)
  }

  function setVariable(key, value, op = 'set') {
    const existing = getVariableEntry(key)
    let newValue = value
    if (op === 'add' && existing && typeof existing.value === 'number') {
      newValue = existing.value + Number(value)
    } else if (op === 'sub' && existing && typeof existing.value === 'number') {
      newValue = existing.value - Number(value)
    }
    setVariableEntry(key, newValue, existing?.desc || '', 'ai')
  }

  function getVariable(key, defaultValue = 0) {
    return globalVariables.value[key] ?? defaultValue
  }

  function addToInventory(item) {
    const existing = player.value.inventory.find(i => i.name === item.name && i.type === item.type)
    if (existing && item.count) existing.count = (existing.count || 1) + (item.count || 1)
    else player.value.inventory.push(normalizeItem(item))
  }

  function removeFromInventory(index, count = 1) {
    const item = player.value.inventory[index]
    if (!item) return
    if (item.count > count) item.count -= count
    else player.value.inventory.splice(index, 1)
  }

  // 规范化物品对象，补齐物品变量默认值
  function normalizeItem(item) {
    const typeIconMap = {
      consumable: 'fa-flask', material: 'fa-gem', talisman: 'fa-shield-halved',
      weapon: 'fa-khanda', armor: 'fa-shirt', accessory: 'fa-ring',
      pill: 'fa-pills', manual: 'fa-book', treasure: 'fa-gem', quest: 'fa-scroll'
    }
    return {
      name: item.name || '未知物品',
      type: item.type || 'material',
      rarity: item.rarity || 'common',       // 品阶: common/fine/rare/epic/legendary/divine
      icon: item.icon || typeIconMap[item.type] || 'fa-circle',
      count: item.count || 1,
      desc: item.desc || '',
      effect: item.effect || '',             // 使用效果描述
      value: item.value ?? 0                 // 价值(灵石)
    }
  }

  // AI 通过 JSON 块更新物品：[{name,type,rarity,count,op:'add'|'sub'|'set',desc,effect,value}]
  function applyItemChanges(changes) {
    if (!Array.isArray(changes)) return
    for (const ch of changes) {
      if (!ch || !ch.name) continue
      const op = ch.op || 'add'
      const idx = player.value.inventory.findIndex(i => i.name === ch.name)
      if (op === 'sub' || op === 'remove') {
        if (idx >= 0) {
          const cnt = ch.count || 1
          if (player.value.inventory[idx].count > cnt) player.value.inventory[idx].count -= cnt
          else player.value.inventory.splice(idx, 1)
        }
      } else if (op === 'set') {
        if (idx >= 0) Object.assign(player.value.inventory[idx], normalizeItem({ ...player.value.inventory[idx], ...ch }))
        else player.value.inventory.push(normalizeItem(ch))
      } else { // add
        if (idx >= 0) player.value.inventory[idx].count = (player.value.inventory[idx].count || 1) + (ch.count || 1)
        else player.value.inventory.push(normalizeItem(ch))
      }
    }
  }

  function addExp(amount) {
    player.value.exp += amount
    while (player.value.exp >= player.value.expToNext) levelUp()
  }

  function levelUp() {
    player.value.exp -= player.value.expToNext
    player.value.level++
    player.value.expToNext = Math.floor(player.value.expToNext * 1.5)
    player.value.availableAttributePoints += 2
    if (player.value.level % 10 === 0 && player.value.realmIndex < REALMS.length - 1) {
      addMemory('milestone', `修为精进，可以尝试突破至${REALMS[player.value.realmIndex + 1].name}期`)
    }
  }

  function breakthroughRealm() {
    if (player.value.realmIndex >= REALMS.length - 1) return false
    const nextRealm = REALMS[player.value.realmIndex + 1]
    player.value.realmIndex++; player.value.realm = nextRealm.id
    player.value.maxHp += nextRealm.hpBonus; player.value.maxMp += nextRealm.mpBonus
    player.value.hp = player.value.maxHp; player.value.mp = player.value.maxMp
    addMemory('milestone', `突破至${nextRealm.name}期！${nextRealm.desc}`)
    return true
  }

  function allocateAttribute(attr) {
    if (player.value.availableAttributePoints <= 0) return false
    if (player.value[attr] !== undefined) { player.value[attr]++; player.value.availableAttributePoints--; return true }
    return false
  }

  function navigateTo(screen) { currentScreen.value = screen }

  // ============ 存档系统 (IndexedDB) ============
  function getSaveData() {
    return {
      player: JSON.parse(JSON.stringify(player.value)),
      globalVariables: JSON.parse(JSON.stringify(globalVariables.value)),
      variableList: JSON.parse(JSON.stringify(variableList.value)),
      memories: JSON.parse(JSON.stringify(memories.value)),
      allMemories: JSON.parse(JSON.stringify(allMemories.value)),
      storyHistory: JSON.parse(JSON.stringify(storyHistory.value)),
      apiConfig: JSON.parse(JSON.stringify(apiConfig.value)),
      enabledApiParams: JSON.parse(JSON.stringify(enabledApiParams.value)),
      variableApiConfig: JSON.parse(JSON.stringify(variableApiConfig.value)),
      memoryApiConfig: JSON.parse(JSON.stringify(memoryApiConfig.value)),
      gameSettings: JSON.parse(JSON.stringify(gameSettings.value)),
      presetPacks: JSON.parse(JSON.stringify(presetPacks.value)),
      activePresetId: activePresetId.value,
      worldBookPacks: JSON.parse(JSON.stringify(worldBookPacks.value)),
      activeWorldBookIds: [...activeWorldBookIds.value],
      globalRegexScripts: JSON.parse(JSON.stringify(globalRegexScripts.value)),
      surroundingNpcs: JSON.parse(JSON.stringify(surroundingNpcs.value)),
      saveTime: Date.now()
    }
  }

  function loadSaveData(data) {
    if (data.player) player.value = data.player
    if (data.globalVariables) globalVariables.value = data.globalVariables
    if (data.memories) memories.value = data.memories
    if (data.storyHistory) storyHistory.value = data.storyHistory
    if (data.apiConfig) apiConfig.value = data.apiConfig
    if (data.enabledApiParams) enabledApiParams.value = data.enabledApiParams
    if (data.variableApiConfig) variableApiConfig.value = data.variableApiConfig
    if (data.memoryApiConfig) memoryApiConfig.value = data.memoryApiConfig
    if (data.gameSettings) gameSettings.value = data.gameSettings
    if (data.presetPacks) presetPacks.value = data.presetPacks
    if (data.activePresetId) activePresetId.value = data.activePresetId
    if (data.worldBookPacks) worldBookPacks.value = data.worldBookPacks
    if (data.activeWorldBookIds) activeWorldBookIds.value = data.activeWorldBookIds
    if (data.globalRegexScripts) globalRegexScripts.value = data.globalRegexScripts
    if (data.variableList) variableList.value = data.variableList
    if (data.allMemories) allMemories.value = data.allMemories
    if (data.surroundingNpcs) surroundingNpcs.value = data.surroundingNpcs
    isInitialized.value = true
  }

  async function saveGame(slot = 'auto') {
    try {
      const data = getSaveData()
      await dbSet('save_' + slot, data)
      // 同时保存消息到消息表
      await dbSaveMessages(storyHistory.value)
      return true
    } catch (e) { console.error('Save failed:', e); return false }
  }

  async function loadGame(slot = 'auto') {
    try {
      const data = await dbGet('save_' + slot)
      if (!data) return false
      loadSaveData(data)
      // 恢复消息
      const msgs = await dbLoadMessages()
      if (msgs.length > 0) storyHistory.value = msgs
      return true
    } catch (e) { console.error('Load failed:', e); return false }
  }

  async function getSaveList() {
    try {
      const all = await dbGetAll('save_')
      const saves = all.filter(item => item && item.player).map(data => ({
        slot: (data.saveTime || '').toString(),
        name: data.player?.name || '未知',
        realm: REALMS[data.player?.realmIndex || 0]?.name || '旋照',
        level: data.player?.level || 1,
        planet: PLANETS.find(p => p.id === data.player?.planet)?.name || '封缘星',
        saveTime: data.saveTime || 0
      }))
      return saves.sort((a, b) => b.saveTime - a.saveTime)
    } catch (e) { return [] }
  }

  async function deleteSave(slot) { await dbDel('save_' + slot) }
  function exportSave(slot = 'auto') { return JSON.stringify(getSaveData(), null, 2) }
  function importSave(jsonStr) {
    try { loadSaveData(JSON.parse(jsonStr)); return true } catch (e) { return false }
  }

  // 初始化加载
  async function init() {
    await initDB()
    loadPresetPacks()
    loadWorldBookPacks()
    loadRegexScripts()
    // 加载保存的API配置
    const savedApi = await dbGet('api_config')
    if (savedApi) Object.assign(apiConfig.value, savedApi)
    const savedParams = await dbGet('enabled_api_params')
    if (savedParams) Object.assign(enabledApiParams.value, savedParams)
    // 尝试恢复上次会话
    const autoSave = await dbGet('save_auto')
    if (autoSave) {
      loadSaveData(autoSave)
      const msgs = await dbLoadMessages()
      if (msgs.length > 0) storyHistory.value = msgs
      isInitialized.value = true
      // 恢复到游戏界面，避免刷新后回到开始界面导致"存档丢失"错觉
      currentScreen.value = 'game'
    }
  }

  return {
    currentScreen, isInitialized, apiConfig, enabledApiParams, buildApiRequestBody,
    variableApiConfig, memoryApiConfig, executionOrder, enabledSideTasks,
    presetPacks, activePresetId, activePreset, globalRegexScripts,
    worldBookPacks, activeWorldBookIds,
    player, globalVariables, variableList, memories, allMemories, surroundingNpcs, storyHistory, gameSettings,
    currentRealm, currentPlanet, hpPercentage, mpPercentage, expPercentage,
    loadPresetPacks, savePresetPack, deletePresetPack, setActivePreset, applyPresetParams,
    loadWorldBookPacks, saveWorldBookPack, deleteWorldBookPack, toggleWorldBookActive, buildWorldBookContext,
    loadRegexScripts, saveRegexScripts, applyRegexScripts,
    resolveApiConfig, hasApiForTask,
    initNewGame, addMemory, setVariable, getVariable, getVariableEntry, setVariableEntry, removeVariableEntry, applyVariableChanges,
    addToInventory, removeFromInventory, normalizeItem, applyItemChanges,
    addExp, levelUp, breakthroughRealm, allocateAttribute, navigateTo,
    saveGame, loadGame, getSaveList, deleteSave, exportSave, importSave, init,
    setSurroundingNpcs, updateNpcVariable
  }
})
