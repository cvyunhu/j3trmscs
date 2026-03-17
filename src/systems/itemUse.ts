import itemUsageData from '@/../data/itemUsage.json'
import type { ItemUsageEffect } from '@/types'
import {
  getRawState,
  getInventoryItemCount,
  removeInventoryItem,
  setAttributes,
  addFlag,
  addBuff
} from '@/state/gameState'

export interface UseItemResult {
  success: boolean
  error?: string
  nextEventId?: string
  /** 仅提示文案（不跳转事件时展示） */
  hintMessage?: string
}

const usageList = itemUsageData as ItemUsageEffect[]
const usageMap = new Map<string, ItemUsageEffect>()
usageList.forEach(e => usageMap.set(e.itemId, e))

export function canUseItem(itemId: string): boolean {
  return usageMap.has(itemId)
}

export function useItem(itemId: string): UseItemResult {
  const usage = usageMap.get(itemId)
  if (!usage) {
    return { success: false, error: '这个物品暂时无法使用。' }
  }

  const state = getRawState()
  const have = getInventoryItemCount(itemId)
  const consume = usage.hintMessage
    ? 0
    : (typeof usage.consumedCount === 'number' ? usage.consumedCount : 1)
  const need = consume > 0 ? consume : 1
  if (have < need) {
    return { success: false, error: '背包里的数量不够用了。' }
  }

  if (consume > 0) {
    removeInventoryItem(itemId, consume)
  }

  if (usage.attributeDelta) {
    const current = state.attributes
    const next: typeof current = { ...current }
    if (usage.attributeDelta.health != null) {
      next.health = clampAttr(current.health + usage.attributeDelta.health)
    }
    if (usage.attributeDelta.mood != null) {
      next.mood = clampAttr(current.mood + usage.attributeDelta.mood)
    }
    if (usage.attributeDelta.hunger != null) {
      next.hunger = clampAttr(current.hunger + usage.attributeDelta.hunger)
    }
    if (usage.attributeDelta.energy != null) {
      next.energy = clampAttr(current.energy + usage.attributeDelta.energy)
    }
    if (usage.attributeDelta.morality != null) {
      next.morality = clampAttr((current.morality ?? 50) + usage.attributeDelta.morality)
    }
    setAttributes(next)
  }

  if (usage.flagsToAdd?.length) {
    for (const f of usage.flagsToAdd) {
      addFlag(f)
    }
  }

  if (usage.buffsToAdd?.length) {
    for (const b of usage.buffsToAdd) {
      if (b.durationDays > 0) {
        addBuff(b.effectTag, b.durationDays)
      }
    }
  }

  return {
    success: true,
    nextEventId: usage.triggerEventId,
    hintMessage: usage.hintMessage
  }
}

function clampAttr(v: number): number {
  if (v < 0) return 0
  if (v > 100) return 100
  return v
}

