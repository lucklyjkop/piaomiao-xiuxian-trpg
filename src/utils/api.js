// API调用工具模块 - 支持OpenAI兼容API
// 包含：主叙事调用、世界书上下文注入、变量更新、记忆提取

import { useGameStore } from '../stores/gameStore.js'
import { buildVariableSnapshot, applyStructuredVariableUpdate } from '../composables/useVariableSystem.js'
import { composeMemoryContext, processLayerMemories } from '../composables/useMemorySystem.js'

/**
 * 构建完整的系统提示词
 */
function buildSystemPrompt(store) {
  const player = store.player
  const realm = store.currentRealm
  const planet = store.currentPlanet
  
  let prompt = ''
  
  // 如果有预设，使用预设的prompts
  if (store.activePreset?.prompts) {
    const sortedPrompts = [...store.activePreset.prompts]
      .filter(p => p.enabled !== false)
      .sort((a, b) => (a.injection_depth || 0) - (b.injection_depth || 0))
    
    for (const pp of sortedPrompts) {
      prompt += pp.content + '\n\n'
    }
  }
  
  // 默认系统提示词（简洁，不教AI做事）
  if (!prompt) {
    prompt = `你是修仙世界的TRPG游戏主持人。用修仙小说文风叙述玩家遭遇的一切。直接沉浸叙事，不要跳出角色解释规则。描写场景、人物、灵气、天地异象。战斗时描述招式和法宝。每次回复末尾附带JSON更新块。`
  }
  
  // 玩家完整状态（使用结构化变量快照）
  prompt += `\n=== 当前世界状态 ===\n`
  prompt += buildVariableSnapshot()
  
  // 世界书上下文
  const worldBookCtx = store.buildWorldBookContext(
    store.storyHistory.slice(-10)
  )
  if (worldBookCtx) {
    prompt += `\n=== 世界知识 ===\n${worldBookCtx}\n`
  }
  
  // 检索记忆上下文（新记忆系统：关键词检索+分层排序）
  const lastUserMsg = store.storyHistory.filter(h => h.role === 'player').slice(-1)[0]
  if (lastUserMsg) {
    const memCtx = composeMemoryContext(lastUserMsg.content, store.allMemories)
    if (memCtx) prompt += memCtx
  }
  
  // 输出格式
  prompt += `\n每次回复末尾以JSON块更新状态：
\`\`\`json
{"narrative_updates":{"hp":0,"mp":0,"exp":0,"gold":0,"spiritStones":0},"variable_changes":[{"key":"k","value":"v","op":"set|add|sub","desc":""}],"item_changes":[{"name":"物品名","type":"consumable|material|weapon|armor|accessory|talisman|pill|manual|treasure|quest","rarity":"common|fine|rare|epic|legendary|divine","count":1,"op":"add|sub|set","desc":"简介","effect":"效果","value":0}],"new_memories":[{"type":"event|npc|quest|milestone|discovery","content":""}],"choices":["",""],"surrounding_npcs":[{"id":"","name":"","realm":"","relation":"neutral|friendly|hostile","icon":"cultivator|merchant|elder|enemy|beast|fairy","desc":"","gender":"男|女","age":"","identity":"身份","variables":{"好感度":50},"items":["随身物品名"]}]}
\`\`\`
说明: 当玩家获得/失去/使用物品时，必须在 item_changes 中记录(op=add获得,sub失去/消耗,set覆盖)。surrounding_npcs 描述当前场景中出现的人物，无人时给空数组。`

  return prompt
}

/**
 * 主API调用 - 发送消息获取AI叙事
 */
export async function sendToAI(userMessage, storyHistory) {
  const store = useGameStore()
  
  if (!store.apiConfig.apiKey) {
    throw new Error('请先在设置中配置API密钥')
  }
  
  const systemPrompt = buildSystemPrompt(store)
  
  const messages = [
    { role: 'system', content: systemPrompt },
    ...storyHistory.slice(-30).map(h => ({
      role: h.role === 'player' ? 'user' : 'assistant',
      content: h.content
    })),
    { role: 'user', content: userMessage }
  ]
  
  const body = store.buildApiRequestBody(messages)
  
  const response = await fetch(store.apiConfig.endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${store.apiConfig.apiKey}`
    },
    body: JSON.stringify(body)
  })
  
  if (!response.ok) {
    const err = await response.text()
    throw new Error(`API请求失败: ${response.status} - ${err}`)
  }
  
  const data = await response.json()
  let content = data.choices?.[0]?.message?.content || ''
  
  // 应用Regex脚本
  content = store.applyRegexScripts(content, 'output')
  
  // 解析GM回复
  const parsed = parseGMResponse(content)
  
  // 应用变量更新
  applyVariableChanges(parsed, store)
  
  // 处理本层记忆
  processLayerMemories(userMessage, content, parsed)

  // 应用物品更新
  if (parsed.item_changes?.length) {
    store.applyItemChanges(parsed.item_changes)
  }

  // 应用周围人物更新
  if (parsed.surrounding_npcs?.length) {
    applySurroundingNpcs(parsed.surrounding_npcs)
  }

  return {
    rawContent: content,
    narrative: parsed.narrative,
    variables: parsed.variable_changes || [],
    items: parsed.item_changes || [],
    memories: parsed.new_memories || [],
    choices: parsed.choices || [],
    narrativeUpdates: parsed.narrative_updates || {},
    surroundingNpcs: parsed.surrounding_npcs || []
  }
}

/**
 * 解析GM回复中的JSON
 */
function parseGMResponse(content) {
  const result = {
    narrative: content,
    narrative_updates: {},
    variable_changes: [],
    item_changes: [],
    new_memories: [],
    choices: [],
    surrounding_npcs: []
  }
  
  const jsonMatch = content.match(/```json\s*\n([\s\S]*?)\n```/)
  if (!jsonMatch) return result
  
  try {
    const json = JSON.parse(jsonMatch[1])
    if (json.narrative_updates) result.narrative_updates = json.narrative_updates
    if (json.variable_changes) result.variable_changes = json.variable_changes
    if (json.item_changes) result.item_changes = json.item_changes
    if (json.new_memories) result.new_memories = json.new_memories
    if (json.choices) result.choices = json.choices
    if (json.surrounding_npcs) result.surrounding_npcs = json.surrounding_npcs
    result.narrative = content.replace(/```json[\s\S]*?```/, '').trim()
  } catch (e) { /* ignore */ }
  
  return result
}

function applySurroundingNpcs(npcs) {
  const store = useGameStore()
  store.setSurroundingNpcs(npcs)
}

/**
 * 应用变量更新到store
 */
function applyVariableChanges(parsed, store) {
  // 应用narrative_updates（直接数值更新）
  const nu = parsed.narrative_updates || {}
  if (nu.hp) store.player.hp = Math.max(0, Math.min(store.player.maxHp, store.player.hp + Number(nu.hp)))
  if (nu.mp) store.player.mp = Math.max(0, Math.min(store.player.maxMp, store.player.mp + Number(nu.mp)))
  if (nu.exp) store.addExp(Number(nu.exp))
  if (nu.gold) store.player.gold = Math.max(0, store.player.gold + Number(nu.gold))
  if (nu.spiritStones) store.player.spiritStones = Math.max(0, store.player.spiritStones + Number(nu.spiritStones))
  
  // 应用variable_changes（使用结构化格式）
  for (const vc of (parsed.variable_changes || [])) {
    if (vc.key) applyStructuredVariableUpdate([vc])
  }
  
  // 应用new_memories
  for (const mem of (parsed.new_memories || [])) {
    if (mem.content) store.addMemory(mem.type || 'event', mem.content)
  }
}

/**
 * 测试API连接
 */
export async function testApiConnection(config) {
  const response = await fetch(config.endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.apiKey}`
    },
    body: JSON.stringify({
      model: config.model,
      messages: [{ role: 'user', content: '请回复"连接成功"' }],
      max_tokens: 50
    })
  })
  if (!response.ok) throw new Error(`连接失败: ${response.status}`)
  const data = await response.json()
  return data.choices?.[0]?.message?.content || '连接成功'
}

/**
 * 本地叙事引擎（无需API）
 */
// ============ 变量系统独立API调用 ============

/**
 * 调用变量API - 分析叙事内容，提取/更新游戏变量
 * 使用独立的API配置（如已启用），否则fallback到主API
 */
export async function callVariableAPI(storyHistory) {
  const store = useGameStore()
  if (!store.enabledSideTasks.includes('variable')) return null
  
  const config = store.resolveApiConfig('variable')
  if (!config.apiKey) return null

  const recentNarrative = storyHistory.slice(-5).map(h =>
    `[${h.role === 'player' ? '玩家' : 'GM'}]: ${h.content}`
  ).join('\n\n')

  const currentVars = store.variableList.map(v =>
    `${v.key} = ${JSON.stringify(v.value)}${v.desc ? ` (${v.desc})` : ''}`
  ).join('\n')

  // 使用详细变量预设构建系统提示词
  let systemPrompt = ''
  const varPreset = VARIABLE_UPDATE_PRESET
  if (varPreset?.entries) {
    for (const entry of varPreset.entries) {
      systemPrompt += `${entry.content}\n\n`
    }
  }

  systemPrompt += `\n当前变量状态:\n${currentVars || '(无)'}`

  try {
    const body = store.buildApiRequestBody([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: recentNarrative }
    ], config)
    if (config.temperature !== undefined) body.temperature = config.temperature
    if (config.maxTokens !== undefined) body.max_tokens = config.maxTokens

    const response = await fetch(config.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${config.apiKey}` },
      body: JSON.stringify(body)
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const data = await response.json()
    const content = data.choices?.[0]?.message?.content || ''
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0])
      if (parsed.variable_changes?.length > 0) {
        store.applyVariableChanges(parsed.variable_changes)
      }
      return parsed
    }
    return null
  } catch (err) {
    console.warn('[变量API] 调用失败:', err.message)
    return null
  }
}

/**
 * 调用记忆API - 分析叙事内容，提取/更新关键记忆
 * 使用独立的API配置（如已启用），否则fallback到主API
 */
export async function callMemoryAPI(storyHistory) {
  const store = useGameStore()
  if (!store.enabledSideTasks.includes('memory')) return null

  const config = store.resolveApiConfig('memory')
  if (!config.apiKey) return null

  const recentNarrative = storyHistory.slice(-5).map(h =>
    `[${h.role === 'player' ? '玩家' : 'GM'}]: ${h.content}`
  ).join('\n\n')

  const existingMemories = store.memories.slice(-15).map(m =>
    `[${m.type}] ${m.content}`
  ).join('\n')

  const systemPrompt = `你是游戏记忆管理系统。分析对话，提取值得记录的关键信息。

已有记忆:
${existingMemories || '(无)'}

请只输出JSON:
{
  "new_memories": [
    {"type": "event|npc|quest|milestone|discovery", "content": "描述"}
  ],
  "memory_updates": [
    {"old_content": "旧内容片段", "new_content": "更新后内容"}
  ]
}
无新信息则输出: {"new_memories": [], "memory_updates": []}
注意: type必须是 event/npc/quest/milestone/discovery 之一，只记录重要信息，避免重复。`

  try {
    const body = store.buildApiRequestBody([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: recentNarrative }
    ], config)
    if (config.temperature !== undefined) body.temperature = config.temperature
    if (config.maxTokens !== undefined) body.max_tokens = config.maxTokens

    const response = await fetch(config.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${config.apiKey}` },
      body: JSON.stringify(body)
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const data = await response.json()
    const content = data.choices?.[0]?.message?.content || ''
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0])
      if (parsed.new_memories) {
        for (const mem of parsed.new_memories) {
          if (mem.content) store.addMemory(mem.type || 'event', mem.content)
        }
      }
      if (parsed.memory_updates) {
        for (const update of parsed.memory_updates) {
          const existing = store.memories.find(m =>
            m.content.includes((update.old_content || '').trim())
          )
          if (existing) existing.content = update.new_content
        }
      }
      return parsed
    }
    return null
  } catch (err) {
    console.warn('[记忆API] 调用失败:', err.message)
    return null
  }
}

/**
 * 执行副任务 - 在主线叙事完成后，并发调用变量和记忆API
 */
export async function runSideTasks(storyHistory) {
  const store = useGameStore()
  const tasks = []

  if (store.enabledSideTasks.includes('variable') && store.hasApiForTask('variable')) {
    tasks.push(callVariableAPI(storyHistory))
  }
  if (store.enabledSideTasks.includes('memory') && store.hasApiForTask('memory')) {
    tasks.push(callMemoryAPI(storyHistory))
  }

  if (tasks.length > 0) {
    // 并发执行，不阻塞UI
    Promise.allSettled(tasks).then(results => {
      const varResult = results[0]
      const memResult = store.enabledSideTasks.includes('variable') && store.enabledSideTasks.includes('memory') ? results[1] : null
      // 静默处理，错误已在各自函数中console.warn
    })
  }
}
