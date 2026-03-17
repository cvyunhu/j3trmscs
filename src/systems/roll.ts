import type { GameState, NpcDef } from '@/types'
import bodyTypes from '@/../data/bodyTypes.json'
import factions from '@/../data/factions.json'
import buildingsData from '@/../data/buildings.json'
import npcsData from '@/../data/npcs.json'

const npcs = npcsData as NpcDef[]
const buildings = buildingsData as { id: string; rollBonus?: Record<string, number> }[]

/** 门派剧情 buff：序号 1～20 对应判定类型，全门派共用 */
const FACTION_BUFF_ROLL_TYPE: Record<number, string> = {
  1: 'combat', 2: 'strength', 3: 'charm', 4: 'survival', 5: 'insight',
  6: 'combat', 7: 'strength', 8: 'insight', 9: 'persuade', 10: 'strength',
  11: 'agility', 12: 'charm', 13: 'survival', 14: 'combat', 15: 'survival',
  16: 'insight', 17: 'persuade', 18: 'survival', 19: 'combat', 20: 'combat'
}
const FACTION_IDS = new Set((factions as { id: string }[]).map(f => f.id))

function getNpcById(id: string): NpcDef | undefined {
  return npcs.find(n => n.id === id)
}

export interface RollResult {
  dice: number
  bodyBonus: number
  factionBonus: number
  /** 家园建筑对该判定类型的加成 */
  homeBonus: number
  /** 人物属性对该判定类型的加成 */
  statBonus: number
  /** 队友提供的判定加成总和 */
  partyBonus: number
  otherBonus: number
  total: number
  success: boolean
  degree: 'critical_success' | 'success' | 'fail' | 'critical_fail'
}

export function roll1d20(): number {
  return Math.floor(Math.random() * 20) + 1
}

export function getRollModifier(state: GameState, rollType: string): { body: number; faction: number; other: number; home: number } {
  const bodyType = (bodyTypes as { id: string; rollBonus: Record<string, number> }[]).find(
    x => x.id === state.profile.bodyTypeId
  )
  const faction = (factions as { id: string; rollBonus: Record<string, number> }[]).find(
    x => x.id === state.profile.factionId
  )
  const body = bodyType?.rollBonus?.[rollType] ?? 0
  const factionVal = faction?.rollBonus?.[rollType] ?? 0
  let home = 0
  for (const b of state.home ?? []) {
    const def = buildings.find(x => x.id === b.buildingId)
    const bonus = def?.rollBonus?.[rollType] ?? 0
    if (bonus && b.level > 0) home += bonus * b.level
  }
  return { body, faction: factionVal, other: 0, home }
}

function getAttributeModifier(state: GameState): number {
  const attrs = state.attributes
  let mod = 0
  if (attrs.energy >= 80) mod += 1
  else if (attrs.energy < 30) mod -= 1
  if (attrs.mood >= 70) mod += 1
  else if (attrs.mood < 40) mod -= 1
  return mod
}

function getBuffModifier(state: GameState, rollType: string): number {
  const buffs = state.activeBuffs ?? []
  let mod = 0
  for (const b of buffs) {
    const tag = b.effectTag
    if (tag === 'brave_boost') {
      if (rollType === 'combat' || rollType === 'strength') mod += 2
      if (rollType === 'insight' || rollType === 'perception') mod -= 1
    } else if (tag === 'social_boost') {
      if (rollType === 'charm' || rollType === 'persuade') mod += 2
    } else if (tag === 'focus_boost') {
      if (rollType === 'insight' || rollType === 'perception') mod += 2
    } else if (tag === 'risk_boost') {
      if (rollType === 'combat' || rollType === 'luck') mod += 2
      if (rollType === 'agility' || rollType === 'perception') mod -= 1
    } else if (tag === 'luck_token') {
      if (rollType === 'luck') mod += 1
    } else if (tag === 'agility_boost') {
      if (rollType === 'agility' || rollType === 'scout') mod += 2
    } else if (tag === 'scavenger_boost') {
      if (rollType === 'survival' || rollType === 'scout') mod += 1
    } else if (tag === 'binocular_scout') {
      if (rollType === 'scout' || rollType === 'perception') mod += 2
      if (rollType === 'insight') mod += 1
    } else if (tag === 'lighter_ready') {
      if (rollType === 'survival') mod += 1
    } else if (tag === 'stinky') {
      if (rollType === 'charm' || rollType === 'persuade') mod -= 2
    } else if (tag === 'armed_sword') {
      if (rollType === 'combat' || rollType === 'strength') mod += 1
    } else if (tag === 'armor_light_buff') {
      if (rollType === 'survival') mod += 1
    } else if (tag === 'warm_coat' || tag === 'rain_coat') {
      if (rollType === 'survival') mod += 1
    } else if (tag === 'hike_shoes') {
      if (rollType === 'agility' || rollType === 'scout') mod += 1
    } else if (tag === 'heal_patch') {
      if (rollType === 'heal') mod += 1
    } else if (['extreme_cold', 'extreme_heat', 'extreme_hail', 'extreme_typhoon', 'extreme_rain', 'extreme_fog', 'extreme_sand', 'extreme_storm', 'extreme_snow', 'extreme_drought'].includes(tag)) {
      if (rollType === 'survival' || rollType === 'agility') mod -= 1
    } else if (tag === `dish_${rollType}_1`) {
      mod += 1
    } else if (tag === `dish_${rollType}_minus1`) {
      mod -= 1
    } else {
      const m = tag.match(/^(\w+)_(\d+)$/)
      if (m && FACTION_IDS.has(m[1])) {
        const slot = parseInt(m[2], 10)
        if (FACTION_BUFF_ROLL_TYPE[slot] === rollType) mod += 1
      }
    }
  }
  return mod
}

export function performRoll(
  state: GameState,
  rollType: string,
  dc: number
): RollResult {
  const dice = roll1d20()
  const { body, faction, other, home } = getRollModifier(state, rollType)
  const attrMod = getAttributeModifier(state)
  const buffMod = getBuffModifier(state, rollType)
  const stats = state.stats ?? {}
  const statBonus = typeof stats[rollType as keyof typeof stats] === 'number' ? stats[rollType as keyof typeof stats]! : 0
  const partyBonus = (state.party ?? []).reduce((sum, npcId) => {
    const npc = getNpcById(npcId)
    const bonus = npc?.rollBonus?.[rollType] ?? 0
    return sum + bonus
  }, 0)
  const total = dice + body + faction + other + home + statBonus + partyBonus + attrMod + buffMod

  let degree: RollResult['degree'] = 'fail'
  if (dice === 20) degree = 'critical_success'
  else if (dice === 1) degree = 'critical_fail'
  else if (total >= dc) degree = 'success'

  return {
    dice,
    bodyBonus: body,
    factionBonus: faction,
    homeBonus: home,
    statBonus,
    partyBonus,
    otherBonus: attrMod + buffMod,
    total,
    success: degree === 'critical_success' || total >= dc,
    degree
  }
}
