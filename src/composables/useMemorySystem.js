// 记忆系统 - 参考 yijiekkk 架构
// 三类记忆：物品记忆 / 本层摘要 / 角色记忆
// 流程：检索→匹配→组合→注入→处理

import { useGameStore } from '../stores/gameStore.js'

// 记忆类型
export const MEMORY_TYPES = {
  ITEM: 'item',       // 物品记忆 - 法宝/丹药/材料/装备
  LAYER: 'layer',     // 本层摘要 - 当前场景/对话的摘要
  CHARACTER: 'character' // 角色记忆 - NPC/人物信息
}

// 记忆对象结构
// { id, type, title, content, keywords:[], layerIndex, timestamp }

let memoryIdCounter = 0
function genMemoryId() { return 'mem_' + Date.now().toString(36) + '_' + (++memoryIdCounter) }

// 创建记忆
export function createMemory(type, title, content, keywords = []) {
  const store = useGameStore()
  return {
    id: genMemoryId(),
    type,
    title,
    content,
    keywords: Array.isArray(keywords) ? keywords : [keywords],
    layerIndex: store.storyHistory.length, // 当前层
    timestamp: Date.now()
  }
}

// 从用户输入/场景提取关键词
export function extractKeywords(text) {
  if (!text) return []
  // 简单分词 + 去重
  const words = text
    .replace(/[，。！？、；：""''（）\n\r]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 2 && w.length <= 8)
    .filter(w => !/^(的|了|是|在|我|你|他|她|它|们|这|那|和|与|或|也|就|都|还|只|把|被|让|给|向|从|对|为|以|到|但|而|所|之|与|及|其|可|能|会|要|已经|因为|所以|如果|虽然|但是|然而|因此|于是|然后|接着|之后|之前|现在|这里|那里)$/.test(w))
  return [...new Set(words)].slice(0, 20)
}

// 关键词匹配度计算 (0-1)
export function keywordMatchScore(memoryKeywords, queryKeywords) {
  if (!memoryKeywords.length || !queryKeywords.length) return 0
  const matchCount = queryKeywords.filter(qk =>
    memoryKeywords.some(mk => mk.includes(qk) || qk.includes(mk))
  ).length
  return matchCount / queryKeywords.length
}

// 检索记忆：返回匹配的记忆 + 关键词覆盖率>=50%的记忆
export function searchMemories(queryText, allMemories) {
  const queryKeywords = extractKeywords(queryText)
  if (!queryKeywords.length) return { matched: [], partial: [] }

  const matched = []
  const partial = []
  const seen = new Set()

  for (const mem of allMemories) {
    if (seen.has(mem.id)) continue
    const score = keywordMatchScore(mem.keywords || [], queryKeywords)
    if (score >= 1) {
      matched.push(mem)
      seen.add(mem.id)
    } else if (score >= 0.5) {
      partial.push(mem)
      seen.add(mem.id)
    }
  }

  return { matched, partial }
}

// 按楼层距离排序 (远→近)
export function sortByLayerDistance(memories) {
  const store = useGameStore()
  const currentLayer = store.storyHistory.length
  return [...memories].sort((a, b) => {
    const distA = currentLayer - (a.layerIndex || 0)
    const distB = currentLayer - (b.layerIndex || 0)
    return distB - distA // 远的排前面
  })
}

// 记忆压缩阈值
const MAX_FULL_MEMORIES = 200

// 压缩旧记忆：前200条保持完整内容，超出部分压缩为标题+摘要
function compressOldMemories(allMemories) {
  if (allMemories.length <= MAX_FULL_MEMORIES) return

  for (let i = MAX_FULL_MEMORIES; i < allMemories.length; i++) {
    if (!allMemories[i].compressed) {
      allMemories[i] = {
        ...allMemories[i],
        compressed: true,
        content: allMemories[i].content
          ? allMemories[i].content.slice(0, 80) + (allMemories[i].content.length > 80 ? '…' : '')
          : ''
      }
    }
  }
}

// 组合检索到的记忆为文本（注入到prompt中）
export function composeMemoryContext(queryText, allMemories) {
  const { matched, partial } = searchMemories(queryText, allMemories)
  const allMatched = sortByLayerDistance([...matched, ...partial])

  if (!allMatched.length) return ''

  let context = '\n【相关记忆】（按时间从远到近排列）\n'

  // 按类型分组
  const charMems = allMatched.filter(m => m.type === MEMORY_TYPES.CHARACTER)
  const itemMems = allMatched.filter(m => m.type === MEMORY_TYPES.ITEM)
  const layerMems = allMatched.filter(m => m.type === MEMORY_TYPES.LAYER)

  function formatMemory(m) {
    if (m.compressed) {
      // 压缩记忆只发送标题+摘要
      return `  [${m.title}] ${m.content}`
    }
    return `  [${m.title}] ${m.content}`
  }

  if (charMems.length) {
    context += '\n◆ 角色记忆:\n'
    charMems.forEach(m => { context += formatMemory(m) + '\n' })
  }

  if (itemMems.length) {
    context += '\n◆ 物品记忆:\n'
    itemMems.forEach(m => { context += formatMemory(m) + '\n' })
  }

  if (layerMems.length) {
    context += '\n◆ 场景摘要:\n'
    layerMems.forEach(m => { context += formatMemory(m) + '\n' })
  }

  return context
}

// 处理本层记忆（在API回复后调用）
export function processLayerMemories(userInput, aiResponse, parsedResult) {
  const store = useGameStore()

  // 1. 从AI回复中提取物品记忆
  if (parsedResult?.new_memories) {
    for (const mem of parsedResult.new_memories) {
      const keywords = extractKeywords(mem.content)
      const mType = mem.type || inferMemoryType(mem.content)
      const newMem = createMemory(mType, mem.content.slice(0, 20), mem.content, keywords)
      store.allMemories.push(newMem)
    }
  }

  // 2. 生成本层摘要记忆
  const layerSummary = aiResponse.slice(0, 50).replace(/\n/g, ' ')
  const layerKeywords = extractKeywords(userInput + ' ' + aiResponse.slice(0, 200))
  const layerMem = createMemory(
    MEMORY_TYPES.LAYER,
    '场景: ' + layerSummary,
    aiResponse.slice(0, 300),
    layerKeywords
  )
  store.allMemories.push(layerMem)

  // 3. 压缩旧记忆（前200条完整，超出则只保留标题+摘要）
  compressOldMemories(store.allMemories)
}

// 推断记忆类型
function inferMemoryType(content) {
  const itemKeywords = ['法宝', '丹药', '灵石', '装备', '武器', '飞剑', '材料', '灵草', '获得', '购买', '炼制', '锻造']
  const charKeywords = ['修士', '散修', '掌门', '弟子', '仙人', '城主', 'NPC', '遇到', '结识', '对话']
  
  const lower = content.toLowerCase()
  if (itemKeywords.some(k => lower.includes(k))) return MEMORY_TYPES.ITEM
  if (charKeywords.some(k => lower.includes(k))) return MEMORY_TYPES.CHARACTER
  return MEMORY_TYPES.LAYER
}

// 新增角色记忆
export function addCharacterMemory(name, info, keywords = []) {
  const store = useGameStore()
  const kw = [...keywords, name]
  const mem = createMemory(MEMORY_TYPES.CHARACTER, name, info, kw)
  store.allMemories.push(mem)
}

// 新增物品记忆
export function addItemMemory(itemName, info) {
  const store = useGameStore()
  const kw = extractKeywords(itemName + ' ' + info)
  kw.push(itemName)
  const mem = createMemory(MEMORY_TYPES.ITEM, itemName, info, kw)
  store.allMemories.push(mem)
}
