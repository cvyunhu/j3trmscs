import type { GameState } from '@/types'
import { FOOD_ITEM_IDS } from './daily'

const NPC_IDS = [
  'npc_doctor', 'npc_soldier',
  'npc_hexian', 'npc_baique', 'npc_jiangtang',
  'npc_muqingrou', 'npc_kangyanbie', 'npc_yuejiahe',
  'npc_fangziyou', 'npc_duanfangxun', 'npc_duanyan'
]

function npcSum(state: GameState): number {
  return NPC_IDS.reduce((s, id) => s + (state.npcAffection[id] ?? 0), 0)
}

function homeLevelSum(state: GameState): number {
  return state.home.reduce((s, b) => s + b.level, 0)
}

function hasFood(state: GameState): boolean {
  const foodIds = new Set(FOOD_ITEM_IDS)
  return state.inventory.some(x => foodIds.has(x.itemId as typeof FOOD_ITEM_IDS[number]) && x.count > 0)
}

function hasWater(state: GameState): boolean {
  return state.inventory.some(x => x.itemId === 'water' && x.count > 0)
}

/** 游戏周期最长天数，到达后强制进入结局 */
export const MAX_DAY = 180

/**
 * 根据当前状态决定触发的结局事件 id（坏结局随时检查；好结局仅 day >= MAX_DAY 时检查）
 */
export function getEndingEventId(state: GameState): string {
  const day = state.day
  const attrs = state.attributes
  const achCount = state.unlockedAchievements.length
  const npcTotal = npcSum(state)
  const homeTotal = homeLevelSum(state)
  const maxBuildingLevel = state.home.length ? Math.max(...state.home.map(b => b.level)) : 0
  const hasRoll = state.flags.includes('first_roll_done')
  const invSize = state.inventory.reduce((s, i) => s + i.count, 0)

  // 坏结局：优先判定
  if (day < 10 && (attrs.energy <= 0 || attrs.mood <= 0)) return 'event_ending_early_death'
  if (!hasFood(state) || !hasWater(state)) return 'event_ending_starve'
  if ((attrs.hunger ?? 80) <= 0) return 'event_ending_starve'
  if (attrs.health <= 0) return 'event_ending_death'
  if (attrs.energy <= 0) return 'event_ending_exhausted'
  if (attrs.mood <= 0) return 'event_ending_depressed'

  // day >= MAX_DAY 时进入好结局判定（按优先级）
  if (day >= MAX_DAY) {
    const morality = attrs.morality ?? 50
    const npcHigh = NPC_IDS.every(id => (state.npcAffection[id] ?? 0) >= 40)
    if (npcHigh && homeTotal >= 5) return 'event_ending_perfect'
    if (homeTotal >= 6) return 'event_ending_home_steady'
    if (npcTotal >= 350) return 'event_ending_friends'
    if (achCount >= 4) return 'event_ending_hero'
    if (maxBuildingLevel >= 3) return 'event_ending_builder'
    if (hasRoll && state.inventory.length >= 10) return 'event_ending_explorer'
    if (morality >= 70) return 'event_ending_mercy'
    if (morality <= 30) return 'event_ending_ruthless'
    if (npcTotal <= 50 && homeTotal <= 1) return 'event_ending_lone'
    if (invSize <= 5) return 'event_ending_barely'
    if (state.home.length === 0) return 'event_ending_wanderer'
    return 'event_ending_180days'
  }

  return ''
}
