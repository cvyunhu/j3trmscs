import { gameState } from '@/state/gameState'

export type NpcAffectionLevelKey =
  | 'none'
  | 'jianghu'
  | 'xiangjian'
  | 'cema'
  | 'gandan'
  | 'moni'
  | 'shengsi'

export interface NpcAffectionLevel {
  key: NpcAffectionLevelKey
  label: string
}

export function getNpcAffection(npcId: string): number {
  return gameState.value.npcAffection[npcId] ?? 0
}

export function getNpcAffectionLevel(value: number): NpcAffectionLevel {
  if (value >= 801) return { key: 'shengsi', label: '生死不离' }
  if (value >= 501) return { key: 'moni', label: '莫逆之交' }
  if (value >= 301) return { key: 'gandan', label: '肝胆相照' }
  if (value >= 201) return { key: 'cema', label: '策马同游' }
  if (value >= 101) return { key: 'xiangjian', label: '相见恨晚' }
  if (value >= 1) return { key: 'jianghu', label: '江湖相逢' }
  return { key: 'none', label: '素不相识' }
}

import type { InviteDialogueKey } from '@/types'

export type { InviteDialogueKey }

/**
 * 根据好感度与是否同意，返回邀请对话 8 档 key。
 * 同意：801+ → acceptHighest，501～800 → acceptHigh，301～500 → acceptMid，101～300 → acceptLow。
 * 拒绝：301+ → refuseHighest，101～300 → refuseHigh，1～100 → refuseMid，0 → refuseLow。
 */
export function getInviteDialogueKey(affection: number, accepted: boolean): InviteDialogueKey {
  if (accepted) {
    if (affection >= 801) return 'acceptHighest'
    if (affection >= 501) return 'acceptHigh'
    if (affection >= 301) return 'acceptMid'
    return 'acceptLow'
  }
  if (affection >= 301) return 'refuseHighest'
  if (affection >= 101) return 'refuseHigh'
  if (affection >= 1) return 'refuseMid'
  return 'refuseLow'
}

/** 从单句或数组中随机取一句；缺省用 fallback */
export function pickInviteDialogueLine(
  lines: string | string[] | undefined,
  fallback: string
): string {
  if (lines == null || lines === '') return fallback
  if (Array.isArray(lines)) {
    if (lines.length === 0) return fallback
    return lines[Math.floor(Math.random() * lines.length)]
  }
  return lines
}

/** 新 8 档查不到时回退到旧 5 档 key（旧数据仅有 acceptHigh/acceptMid/acceptLow 等） */
const ACCEPT_FALLBACK_KEYS: Record<string, InviteDialogueKey[]> = {
  acceptHighest: ['acceptHigh'],
  acceptHigh: [],
  acceptMid: ['acceptHigh'],
  acceptLow: ['acceptMid'],
}
const REFUSE_FALLBACK_KEYS: Record<string, InviteDialogueKey[]> = {
  refuseHighest: ['refuseHigh'],
  refuseHigh: [],
  refuseMid: [],
  refuseLow: [],
}

/** 从 NPC 的 inviteDialogues 中按 key 取句（支持新 8 档 + 旧 key 回退），再 pick 一句 */
export function resolveInviteDialogue(
  dialogues: Record<string, string | string[] | undefined> | undefined,
  key: InviteDialogueKey,
  accepted: boolean
): string {
  const fallbackMap = accepted ? ACCEPT_FALLBACK_KEYS : REFUSE_FALLBACK_KEYS
  const defaultLine = accepted ? '好。' : '……算了。'
  let line = dialogues?.[key]
  if (line == null || (typeof line === 'string' && line === '') || (Array.isArray(line) && line.length === 0)) {
    const fallbacks = fallbackMap[key]
    if (fallbacks?.length) {
      for (const k of fallbacks) {
        line = dialogues?.[k]
        if (line != null && (typeof line !== 'string' || line !== '') && (!Array.isArray(line) || line.length > 0))
          break
      }
    }
  }
  return pickInviteDialogueLine(line, defaultLine)
}

