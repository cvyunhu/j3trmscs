import type { GameState } from '@/types'
import { getRawState, setGameState } from '@/state/gameState'

const SAVE_KEY_PREFIX = 'jw3_save_'
const SLOT_COUNT = 3

export function saveToSlot(slot: number): boolean {
  if (slot < 0 || slot >= SLOT_COUNT) return false
  const state = getRawState()
  try {
    const key = SAVE_KEY_PREFIX + slot
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, JSON.stringify(state))
      return true
    }
  } catch (_) {}
  return false
}

export function loadFromSlot(slot: number): GameState | null {
  if (slot < 0 || slot >= SLOT_COUNT) return null
  try {
    const key = SAVE_KEY_PREFIX + slot
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(key)
      if (!raw) return null
      const state = JSON.parse(raw) as GameState
      setGameState(state)
      return state
    }
  } catch (_) {}
  return null
}

export function hasSaveInSlot(slot: number): boolean {
  if (slot < 0 || slot >= SLOT_COUNT) return false
  try {
    const key = SAVE_KEY_PREFIX + slot
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(key) != null
    }
  } catch (_) {}
  return false
}

export function getSlotCount(): number {
  return SLOT_COUNT
}

export function clearSlot(slot: number): void {
  if (slot < 0 || slot >= SLOT_COUNT) return
  try {
    const key = SAVE_KEY_PREFIX + slot
    if (typeof localStorage !== 'undefined') localStorage.removeItem(key)
  } catch (_) {}
}
