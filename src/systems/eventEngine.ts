import type { EventDef, EventOption } from '@/types'
import eventsData from '@/../data/events.json'
import type { PlayerAttributes } from '@/types'
import { getRawState, addInventoryItem, removeInventoryItem, addNpcAffection, addFlag, setAttributes, getAttributes, applyStatDelta, addKnownNpc, getGold, addGold, spendGold, getYuan, addYuan, spendYuan, addPendingDelivery, setGameState, addBuff } from '@/state/gameState'
import { createDeliveryOrder } from '@/systems/delivery'

const eventsMap = new Map<string, EventDef>()
;(eventsData as EventDef[]).forEach(e => eventsMap.set(e.id, e))

export function getEvent(eventId: string): EventDef | undefined {
  return eventsMap.get(eventId)
}

/** 今日行动基础选项 id（末世后固定展示）；其余为阈值分支，末世后每日仅随机抽 1 条满足条件的展示 */
const DAILY_CHOICE_BASE_IDS = ['explore', 'rest', 'social']
const DAILY_CHOICE_MAX_BRANCHES = 1

function passesOption(opt: EventOption, eventId: string, state: ReturnType<typeof getRawState>): boolean {
  // 今日行动百条阈值分支仅末世后出现，末世前一律不展示（先于 condition 判断，避免条件满足时提前 return true）
  if (eventId === 'event_day_minus3_choice' && state.day < 0 && opt.id.startsWith('branch_')) return false
  if (opt.cost?.length) {
    const canPay = opt.cost.every(
      ({ itemId, count }) => (state.inventory.find(x => x.itemId === itemId)?.count ?? 0) >= count
    )
    if (!canPay) return false
  }
  if (opt.goldDelta != null && opt.goldDelta < 0) {
    if (getGold() < -opt.goldDelta) return false
  }
  if (opt.yuanDelta != null && opt.yuanDelta < 0) {
    if (getYuan() < -opt.yuanDelta) return false
  }
  if (opt.requireNoFlag && state.flags.includes(opt.requireNoFlag)) {
    return false
  }
  if (opt.condition) {
    if (opt.condition.type === 'item' && opt.condition.key) {
      const inv = state.inventory.find(x => x.itemId === opt.condition!.key)
      const have = inv ? inv.count : 0
      const need = (opt.condition.value as number) ?? 1
      return have >= need
    }
    if (opt.condition.type === 'flag' && opt.condition.key) {
      return state.flags.includes(opt.condition.key)
    }
    if (opt.condition.type === 'buildingLevel' && opt.condition.key) {
      const b = state.home.find(x => x.buildingId === opt.condition!.key)
      const level = b ? b.level : 0
      const need = (opt.condition.value as number) ?? 1
      return level >= need
    }
    if (opt.condition.type === 'npcAffection' && opt.condition.key) {
      const aff = state.npcAffection[opt.condition.key] ?? 0
      const need = (opt.condition.value as number) ?? 0
      return aff >= need
    }
    if (opt.condition.type === 'faction' && opt.condition.key) {
      return state.profile.factionId === opt.condition.key
    }
    if (opt.condition.type === 'moralityMin' && typeof opt.condition.value === 'number') {
      const m = state.attributes.morality ?? 50
      return m >= opt.condition.value
    }
    if (opt.condition.type === 'moralityMax' && typeof opt.condition.value === 'number') {
      const m = state.attributes.morality ?? 50
      return m <= opt.condition.value
    }
    if (opt.condition.type === 'goldMin' && typeof opt.condition.value === 'number') {
      return getGold() >= opt.condition.value
    }
    if (opt.condition.type === 'goldMax' && typeof opt.condition.value === 'number') {
      return getGold() <= opt.condition.value
    }
    if (opt.condition.type === 'yuanMin' && typeof opt.condition.value === 'number') {
      return getYuan() >= opt.condition.value
    }
    if (opt.condition.type === 'yuanMax' && typeof opt.condition.value === 'number') {
      return getYuan() <= opt.condition.value
    }
    if (opt.condition.type === 'hasBuff' && opt.condition.key) {
      const buffs = state.activeBuffs ?? []
      return buffs.some(b => b.effectTag === opt.condition!.key)
    }
    if (opt.condition.type === 'partyHas' && opt.condition.key) {
      return (state.party ?? []).includes(opt.condition.key)
    }
    // 心情/体力/饥饿/生命 阈值（今日行动分支用）
    const attrKey = opt.condition.type.replace(/Min|Max$/, '') as keyof PlayerAttributes
    const isMin = opt.condition.type.endsWith('Min')
    const isMax = opt.condition.type.endsWith('Max')
    const need = typeof opt.condition.value === 'number' ? opt.condition.value : 0
    if ((isMin || isMax) && (attrKey === 'mood' || attrKey === 'energy' || attrKey === 'hunger' || attrKey === 'health')) {
      const val = state.attributes[attrKey] ?? 50
      if (isMin) return val >= need
      return val <= need
    }
  }
  const used = state.shopSelectionsUsed ?? 0
  if (used >= 2) {
    if (eventId === 'event_shop_entry') {
      if (opt.id === 'shop_supermarket' || opt.id === 'shop_wholesale' || opt.id === 'shop_online') {
        return false
      }
    }
    if (eventId === 'event_day_minus3_choice' && opt.id === 'shop_focus') return false
  }
  if (eventId === 'event_day_minus3_choice') {
    const day = state.day
    if (day < 0 && opt.id === 'explore') return false
    if (day >= 0 && opt.id === 'shop_focus') return false
    if (day < 0 && opt.id.startsWith('branch_')) return false
  }
  return true
}

function shuffleSlice<T>(arr: T[], max: number): T[] {
  const copy = arr.slice()
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, max)
}

export function getOptionsForEvent(eventId: string): EventOption[] {
  const event = eventsMap.get(eventId)
  if (!event) return []
  const state = getRawState()
  if (event.dayRange) {
    const [min, max] = event.dayRange
    if (state.day < min || state.day > max) return []
  }
  if (event.requireFaction && state.profile.factionId !== event.requireFaction) return []
  // 末世后今日行动：基础选项 + 满足条件的阈值分支随机抽取 1 条
  if (eventId === 'event_day_minus3_choice' && state.day >= 0) {
    const baseOpts = event.options.filter(o => DAILY_CHOICE_BASE_IDS.includes(o.id))
    const branchOpts = event.options.filter(o => !DAILY_CHOICE_BASE_IDS.includes(o.id) && o.id !== 'shop_focus')
    const baseFiltered = baseOpts.filter(opt => passesOption(opt, eventId, state))
    const branchFiltered = branchOpts.filter(opt => passesOption(opt, eventId, state))
    const sampled = shuffleSlice(branchFiltered, DAILY_CHOICE_MAX_BRANCHES)
    return [...baseFiltered, ...sampled]
  }
  return event.options.filter(opt => passesOption(opt, eventId, state))
}

/** 随游戏进程的物资获得系数：末世前 1.0，末世后随天数递减，最少 0.15 */
function getRewardScale(): number {
  const day = getRawState().day
  if (day < 0) return 1
  return Math.max(0.15, 1 - day * 0.03)
}

/** 应用属性变化（共用） */
function applyAttributeDelta(delta: Partial<Record<keyof PlayerAttributes, number>> | undefined): void {
  if (!delta || Object.keys(delta).length === 0) return
  const attrs = getAttributes()
  const next: Partial<PlayerAttributes> = {}
  for (const k of ['health', 'mood', 'hunger', 'energy', 'morality'] as const) {
    const d = delta[k]
    if (d != null) next[k] = Math.max(0, Math.min(100, (attrs[k] ?? 50) + d))
  }
  setAttributes(next)
}

/**
 * 应用选项效果。若传入 rollSuccess，则按骰点结果只应用成功或失败分支效果；否则按原逻辑应用全部效果。
 */
export function applyOptionEffects(opt: EventOption, rollSuccess?: boolean): void {
  const scale = getRewardScale()

  if (rollSuccess === true) {
    // 骰点成功：消耗 cost + 原有正收益 + onSuccess*
    if (opt.cost?.length) {
      const allRemoved = opt.cost.every(({ itemId, count }) => {
        const inv = getRawState().inventory.find(x => x.itemId === itemId)
        return inv ? inv.count >= count : false
      })
      if (!allRemoved) return
      opt.cost.forEach(({ itemId, count }) => removeInventoryItem(itemId, count))
    }
    opt.reward?.forEach(({ itemId, count }) => {
      const scaled = Math.max(1, Math.round(count * scale))
      addInventoryItem(itemId, scaled)
    })
    opt.npcAffection?.forEach(({ npcId, delta }) => addNpcAffection(npcId, delta))
    if (opt.setFlag) addFlag(opt.setFlag)
    applyAttributeDelta(opt.attributeDelta)
    if (opt.statDelta && Object.keys(opt.statDelta).length > 0) applyStatDelta(opt.statDelta)
    if (opt.meetNpc) addKnownNpc(opt.meetNpc)
    if (opt.goldDelta && opt.goldDelta !== 0) {
      if (opt.goldDelta > 0) addGold(opt.goldDelta)
      else spendGold(-opt.goldDelta)
    }
    if (opt.yuanDelta && opt.yuanDelta !== 0) {
      if (opt.yuanDelta > 0) addYuan(opt.yuanDelta)
      else spendYuan(-opt.yuanDelta)
    }
    const any = opt as any
    if (any.addDelivery?.items && any.addDelivery?.source && typeof any.addDelivery.arrivalOffsetDays === 'number') {
      const day = getRawState().day
      addPendingDelivery(createDeliveryOrder(any.addDelivery.source, day + any.addDelivery.arrivalOffsetDays, any.addDelivery.items))
    }
    if (typeof any.shopSelectionDelta === 'number' && any.shopSelectionDelta !== 0) {
      const state = getRawState()
      setGameState({ ...state, shopSelectionsUsed: Math.max(0, (state.shopSelectionsUsed ?? 0) + any.shopSelectionDelta) })
    }
    // onSuccess*
    opt.onSuccessReward?.forEach(({ itemId, count }) => addInventoryItem(itemId, Math.max(1, Math.round(count * scale))))
    opt.onSuccessNpcAffection?.forEach(({ npcId, delta }) => addNpcAffection(npcId, delta))
    if (opt.onSuccessSetFlag) addFlag(opt.onSuccessSetFlag)
    applyAttributeDelta(opt.onSuccessAttributeDelta)
    if (opt.onSuccessGoldDelta && opt.onSuccessGoldDelta !== 0) {
      if (opt.onSuccessGoldDelta > 0) addGold(opt.onSuccessGoldDelta)
      else spendGold(-opt.onSuccessGoldDelta)
    }
    if (opt.onSuccessYuanDelta && opt.onSuccessYuanDelta !== 0) {
      if (opt.onSuccessYuanDelta > 0) addYuan(opt.onSuccessYuanDelta)
      else spendYuan(-opt.onSuccessYuanDelta)
    }
    opt.onSuccessBuffsToAdd?.forEach(({ effectTag, durationDays }) => addBuff(effectTag, durationDays))
    return
  }

  if (rollSuccess === false) {
    // 骰点失败：只应用 onFail* 惩罚
    applyAttributeDelta(opt.onFailAttributeDelta)
    if (opt.onFailGoldDelta && opt.onFailGoldDelta !== 0) {
      if (opt.onFailGoldDelta > 0) addGold(opt.onFailGoldDelta)
      else spendGold(-opt.onFailGoldDelta)
    }
    if (opt.onFailYuanDelta && opt.onFailYuanDelta !== 0) {
      if (opt.onFailYuanDelta > 0) addYuan(opt.onFailYuanDelta)
      else spendYuan(-opt.onFailYuanDelta)
    }
    opt.onFailBuffsToAdd?.forEach(({ effectTag, durationDays }) => addBuff(effectTag, durationDays))
    if (opt.onFailCost?.length) {
      opt.onFailCost.forEach(({ itemId, count }) => removeInventoryItem(itemId, count))
    }
    if (opt.onFailSetFlag) addFlag(opt.onFailSetFlag)
    return
  }

  // 无 roll：原有逻辑
  if (opt.cost?.length) {
    const allRemoved = opt.cost.every(({ itemId, count }) => {
      const inv = getRawState().inventory.find(x => x.itemId === itemId)
      return inv ? inv.count >= count : false
    })
    if (!allRemoved) return
    opt.cost.forEach(({ itemId, count }) => removeInventoryItem(itemId, count))
  }
  opt.reward?.forEach(({ itemId, count }) => {
    const scaled = Math.max(1, Math.round(count * scale))
    addInventoryItem(itemId, scaled)
  })
  opt.npcAffection?.forEach(({ npcId, delta }) => addNpcAffection(npcId, delta))
  if (opt.setFlag) addFlag(opt.setFlag)
  applyAttributeDelta(opt.attributeDelta)
  if (opt.statDelta && Object.keys(opt.statDelta).length > 0) applyStatDelta(opt.statDelta)
  if (opt.meetNpc) addKnownNpc(opt.meetNpc)
  if (opt.goldDelta && opt.goldDelta !== 0) {
    if (opt.goldDelta > 0) addGold(opt.goldDelta)
    else spendGold(-opt.goldDelta)
  }
  if (opt.yuanDelta && opt.yuanDelta !== 0) {
    if (opt.yuanDelta > 0) addYuan(opt.yuanDelta)
    else spendYuan(-opt.yuanDelta)
  }
  const any = opt as any
  if (any.addDelivery && Array.isArray(any.addDelivery.items) && any.addDelivery.source && typeof any.addDelivery.arrivalOffsetDays === 'number') {
    const day = getRawState().day
    const order = createDeliveryOrder(
      any.addDelivery.source,
      day + any.addDelivery.arrivalOffsetDays,
      any.addDelivery.items
    )
    addPendingDelivery(order)
  }
  if (typeof any.shopSelectionDelta === 'number' && any.shopSelectionDelta !== 0) {
    const state = getRawState()
    const used = state.shopSelectionsUsed ?? 0
    const next = Math.max(0, used + any.shopSelectionDelta)
    setGameState({ ...state, shopSelectionsUsed: next })
  }
}

export function getNextEventId(opt: EventOption, rollSuccess?: boolean): string | undefined {
  if (rollSuccess !== undefined && opt.roll) {
    return rollSuccess ? opt.successEventId : opt.failEventId
  }
  return opt.nextEventId
}
