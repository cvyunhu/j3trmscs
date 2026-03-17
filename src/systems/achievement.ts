import type { GameState } from '@/types'
import achievementsData from '@/../data/achievements.json'
import { getRawState, unlockAchievement } from '@/state/gameState'

const achievements = achievementsData as { id: string; condition: { type: string; [k: string]: unknown } }[]

let totalRollCount = 0

export function setRollCountForSession(count: number) {
  totalRollCount = count
}

export function incrementRollCount() {
  totalRollCount += 1
}

export function checkAchievements(): string[] {
  const state = getRawState()
  const newlyUnlocked: string[] = []

  for (const ach of achievements) {
    if (state.unlockedAchievements.includes(ach.id)) continue
    const cond = ach.condition
    let ok = false
    if (cond.type === 'rollCount' && typeof (cond as { min?: number }).min === 'number') {
      ok = totalRollCount >= (cond as { min: number }).min
    } else if (cond.type === 'dayReached' && typeof (cond as { day?: number }).day === 'number') {
      ok = state.day >= (cond as { day: number }).day
    } else if (cond.type === 'buildingLevel' && typeof (cond as { level?: number }).level === 'number') {
      const c = cond as { buildingId?: string; level: number }
      if (typeof c.buildingId === 'string') {
        const b = state.home.find(h => h.buildingId === c.buildingId)
        ok = b != null && b.level >= c.level
      } else {
        ok = state.home.some(b => b.level >= c.level)
      }
    } else if (cond.type === 'npcAffection' && typeof (cond as { value?: number }).value === 'number') {
      const c = cond as { key?: string; value: number }
      if (typeof c.key === 'string') {
        ok = (state.npcAffection[c.key] ?? 0) >= c.value
      } else {
        ok = Object.values(state.npcAffection).some(v => v >= c.value)
      }
    } else if (cond.type === 'itemTypes' && typeof (cond as { count?: number }).count === 'number') {
      ok = state.inventory.length >= (cond as { count: number }).count
    } else if (cond.type === 'flag' && typeof (cond as { key?: string }).key === 'string') {
      ok = state.flags.includes((cond as { key: string }).key)
    } else if (cond.type === 'flagAny' && Array.isArray((cond as { keys?: string[] }).keys)) {
      const keys = (cond as { keys: string[] }).keys
      ok = keys.some(k => state.flags.includes(k))
    } else if (cond.type === 'knownNpcCount' && typeof (cond as { min?: number }).min === 'number') {
      ok = (state.knownNpcs ?? []).length >= (cond as { min: number }).min
    } else if (cond.type === 'goldReached' && typeof (cond as { min?: number }).min === 'number') {
      ok = state.gold >= (cond as { min: number }).min
    } else if (cond.type === 'flagCountOf' && Array.isArray((cond as { keys?: string[] }).keys) && typeof (cond as { min?: number }).min === 'number') {
      const keys = (cond as { keys: string[]; min: number }).keys
      const min = (cond as { keys: string[]; min: number }).min
      ok = keys.filter(k => state.flags.includes(k)).length >= min
    }
    if (ok) {
      unlockAchievement(ach.id)
      newlyUnlocked.push(ach.id)
    }
  }

  return newlyUnlocked
}
