// 参考 yijiekkk useVariableSystem.js 移植
// 结构化变量系统：player/npcs/time/location/state
import { ref, computed } from 'vue'
import { useGameStore } from '../stores/gameStore.js'

// 默认空状态模板
export const DEFAULT_VARIABLE_STATE = {
  time: '清晨',
  location: {
    planet: '封缘星',
    region: '天缘城',
    detail: '传送大殿前'
  },
  state: {
    天气: '晴朗',
    世界大事: []
  }
}

// 默认玩家属性模板
export const DEFAULT_PLAYER_ATTRIBUTES = {
  // 核心
  生命值: 500, 法力值: 200,
  攻击力: 10, 防御力: 5, 速度: 5,
  // 基础属性
  力量: 5, 敏捷: 5, 智力: 5, 体质: 5, 精神: 5, 气运: 5,
  // 战斗统计
  击杀数: 0, 死亡数: 0, 战斗胜利: 0
}

// 从gameStore同步玩家数据到结构化state
export function buildPlayerState() {
  const store = useGameStore()
  const p = store.player
  const realm = store.currentRealm

  return {
    姓名: p.name,
    性别: '男',
    境界: realm?.name || '旋照',
    境界阶位: realm?.stage || 1,
    等级: p.level,
    经验: p.exp,
    下级经验: p.expToNext,
    职业: p.sectName || '散修',
    灵根: p.spiritRoot,
    属性: {
      生命值: p.hp,
      最大生命值: p.maxHp,
      法力值: p.mp,
      最大法力值: p.maxMp,
      攻击力: p.atk,
      防御力: p.def,
      速度: p.spd,
      力量: p.strength,
      敏捷: p.agility,
      智力: p.intelligence,
      体质: p.constitution,
      精神: p.spirit,
      气运: p.luck
    },
    物品列表: (p.inventory || []).map(item => ({
      名称: item.name,
      类型: item.type,
      品阶: item.rarity || 'common',
      数量: item.count || 1,
      描述: item.desc || '',
      效果: item.effect || ''
    })),
    装备列表: Object.entries(p.equipment || {})
      .filter(([_, v]) => v)
      .map(([slot, item]) => ({
        槽位: slot,
        名称: item?.name || '',
        类型: item?.type || ''
      })),
    天赋: (p.talents || []).map(tid => tid),
    金币: p.gold,
    灵石: p.spiritStones,
    可用属性点: p.availableAttributePoints
  }
}

// 构建完整的变量状态快照（注入到prompt中）
export function buildVariableSnapshot() {
  const store = useGameStore()
  const player = buildPlayerState()
  const planet = store.currentPlanet

  let text = ''

  // 时间和位置
  text += `时间: ${DEFAULT_VARIABLE_STATE.time}\n`
  text += `位置: ${planet?.name || '封缘星'} · ${DEFAULT_VARIABLE_STATE.location.region} · ${DEFAULT_VARIABLE_STATE.location.detail}\n`
  text += `天气: ${DEFAULT_VARIABLE_STATE.state.天气}\n\n`

  // 玩家数据
  text += `【玩家】${player.姓名}\n`
  text += `境界: ${player.境界}期(第${player.境界阶位}阶) | 等级: ${player.等级} | 职业: ${player.职业}\n`
  text += `灵根: ${player.灵根} | 灵石: ${player.灵石} | 金币: ${player.金币}\n`
  text += `生命: ${player.属性.生命值}/${player.属性.最大生命值} | 法力: ${player.属性.法力值}/${player.属性.最大法力值}\n`
  text += `攻击: ${player.属性.攻击力} | 防御: ${player.属性.防御力} | 速度: ${player.属性.速度}\n`
  text += `力量: ${player.属性.力量} 敏捷: ${player.属性.敏捷} 智力: ${player.属性.智力} 体质: ${player.属性.体质} 精神: ${player.属性.精神} 气运: ${player.属性.气运}\n`

  // 天赋
  if (player.天赋.length > 0) {
    text += `天赋: ${player.天赋.join(', ')}\n`
  }

  // 物品
  if (player.物品列表.length > 0) {
    text += `\n【物品】\n`
    player.物品列表.forEach(item => {
      text += `- ${item.名称} x${item.数量} [${item.品阶}/${item.类型}]${item.效果 ? ' - ' + item.效果 : ''}\n`
    })
  }

  // 装备
  if (player.装备列表.length > 0) {
    text += `\n【装备】\n`
    player.装备列表.forEach(eq => {
      text += `- [${eq.槽位}] ${eq.名称}\n`
    })
  }

  // 周围人物
  const npcs = store.surroundingNpcs || []
  if (npcs.length > 0) {
    text += `\n【周围人物】\n`
    npcs.forEach(n => {
      const rel = { friendly: '友善', neutral: '中立', hostile: '敌意' }[n.relation] || '中立'
      text += `- ${n.name}${n.realm ? '(' + n.realm + '期)' : ''} [${rel}]${n.identity ? ' ' + n.identity : ''}`
      const vk = Object.entries(n.variables || {})
      if (vk.length) text += ' {' + vk.map(([k, v]) => `${k}:${v}`).join(', ') + '}'
      text += '\n'
    })
  }

  // 全局变量
  const vars = Object.entries(store.globalVariables)
  if (vars.length > 0) {
    text += `\n【全局变量】\n`
    vars.slice(0, 15).forEach(([k, v]) => {
      text += `- ${k}: ${JSON.stringify(v)}\n`
    })
  }

  return text
}

// 从AI响应应用变量更新（结构化格式）
export function applyStructuredVariableUpdate(changes) {
  const store = useGameStore()

  for (const change of changes) {
    const { key, value, op } = change

    // 映射到player属性
    const attrMap = {
      'hp': 'hp', '生命值': 'hp',
      'mp': 'mp', '法力值': 'mp',
      'exp': null, '经验': null,
      'gold': 'gold', '金币': 'gold',
      'spiritStones': 'spiritStones', '灵石': 'spiritStones',
      'atk': 'atk', '攻击力': 'atk',
      'def': 'def', '防御力': 'def',
      'spd': 'spd', '速度': 'spd',
      'strength': 'strength', '力量': 'strength',
      'agility': 'agility', '敏捷': 'agility',
      'intelligence': 'intelligence', '智力': 'intelligence',
      'constitution': 'constitution', '体质': 'constitution',
      'spirit': 'spirit', '精神': 'spirit',
      'luck': 'luck', '气运': 'luck'
    }

    const mappedKey = attrMap[key]

    if (mappedKey === null) {
      // 特殊处理exp
      if (key === 'exp' || key === '经验') {
        store.addExp(Number(value))
      }
    } else if (mappedKey && mappedKey in store.player) {
      const current = Number(store.player[mappedKey]) || 0
      if (op === 'add') store.player[mappedKey] = current + Number(value)
      else if (op === 'sub') store.player[mappedKey] = current - Number(value)
      else store.player[mappedKey] = value

      // 限制HP/MP范围
      if (mappedKey === 'hp') store.player.hp = Math.max(0, Math.min(store.player.maxHp, store.player.hp))
      if (mappedKey === 'mp') store.player.mp = Math.max(0, Math.min(store.player.maxMp, store.player.mp))
    } else {
      // 未映射的变量存入globalVariables
      store.setVariable(key, value, op || 'set')
    }
  }
}

// 获取用于UI显示的变量列表
export function getDisplayVariables() {
  const store = useGameStore()
  const player = buildPlayerState()
  const result = []

  // 核心属性
  result.push({ key: '生命值', value: `${player.属性.生命值}/${player.属性.最大生命值}`, desc: 'HP', source: 'core' })
  result.push({ key: '法力值', value: `${player.属性.法力值}/${player.属性.最大法力值}`, desc: 'MP', source: 'core' })
  result.push({ key: '攻击力', value: player.属性.攻击力, desc: 'ATK', source: 'core' })
  result.push({ key: '防御力', value: player.属性.防御力, desc: 'DEF', source: 'core' })
  result.push({ key: '速度', value: player.属性.速度, desc: 'SPD', source: 'core' })

  // 基础属性
  result.push({ key: '力量', value: player.属性.力量, desc: 'STR', source: 'attr' })
  result.push({ key: '敏捷', value: player.属性.敏捷, desc: 'AGI', source: 'attr' })
  result.push({ key: '智力', value: player.属性.智力, desc: 'INT', source: 'attr' })
  result.push({ key: '体质', value: player.属性.体质, desc: 'CON', source: 'attr' })
  result.push({ key: '精神', value: player.属性.精神, desc: 'SPR', source: 'attr' })
  result.push({ key: '气运', value: player.属性.气运, desc: 'LCK', source: 'attr' })

  // 全局变量
  for (const [k, v] of Object.entries(store.globalVariables)) {
    result.push({ key: k, value: v, desc: '', source: 'global' })
  }

  return result
}
