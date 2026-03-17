import type { NpcAffectionLevelKey } from '@/systems/npc'
import { getNpcAffection, getNpcAffectionLevel } from '@/systems/npc'
import { getRawState, addMailEntry } from '@/state/gameState'
import npcMailData from '@/../data/npcMail.json'

export interface MailTemplate {
  type: 'letter' | 'gift'
  title: string
  body: string
  reward?: { itemId: string; count: number }
}

const SOCIAL_NPC_IDS = [
  'npc_hexian',
  'npc_baique',
  'npc_jiangtang',
  'npc_muqingrou',
  'npc_kangyanbie',
  'npc_yuejiahe',
  'npc_fangziyou',
  'npc_duanfangxun',
  'npc_duanyan'
] as const

const MAIL_CHANCE_PER_NPC_PER_DAY = 0.2

export function getMailTemplates(npcId: string, levelKey: NpcAffectionLevelKey): MailTemplate[] {
  if (levelKey === 'none') return []
  const data = npcMailData as Record<string, Record<string, MailTemplate[]>>
  const npcTiers = data[npcId]
  if (!npcTiers) return []
  return npcTiers[levelKey] ?? []
}

export function generateMailForDay(day: number): void {
  if (day < 0) return
  const state = getRawState()
  const known = state.knownNpcs ?? []
  const mailbox = state.mailbox ?? []
  const alreadySentThisDay = new Set(
    mailbox.filter(m => m.sendDay === day).map(m => m.npcId)
  )

  for (const npcId of SOCIAL_NPC_IDS) {
    if (!known.includes(npcId)) continue
    if (alreadySentThisDay.has(npcId)) continue
    const aff = getNpcAffection(npcId)
    const { key: levelKey } = getNpcAffectionLevel(aff)
    const templates = getMailTemplates(npcId, levelKey)
    if (templates.length === 0) continue
    if (Math.random() >= MAIL_CHANCE_PER_NPC_PER_DAY) continue
    const template = templates[Math.floor(Math.random() * templates.length)]
    addMailEntry({
      npcId,
      type: template.type,
      title: template.title,
      body: template.body,
      sendDay: day,
      reward: template.reward
    })
    alreadySentThisDay.add(npcId)
  }
}
