<template>
  <div class="event-screen screen-bg" :style="eventScreenBgStyle">
    <div class="screen-bg-overlay" aria-hidden="true"></div>
    <div class="event-screen-content">
    <template v-if="isRedirectingEvent">
      <!-- redirect-only events: render nothing while watch callback redirects -->
    </template>
    <template v-else-if="currentEvent">
      <PanelFrame>
        <div class="event-card" :class="{ 'event-card--trade': isMerchantTrade }">
          <!-- 游商六爷交易界面：游戏式双栏布局 -->
          <template v-if="isMerchantTrade">
            <div class="event-card-ornament">
              <svg width="100%" height="12" viewBox="0 0 320 12">
                <line x1="0" y1="6" x2="140" y2="6" stroke="currentColor" stroke-width="0.8" opacity="0.6" />
                <polygon points="160,1 167,6 160,11 153,6" fill="currentColor" opacity="0.9" />
                <line x1="180" y1="6" x2="320" y2="6" stroke="currentColor" stroke-width="0.8" opacity="0.6" />
              </svg>
            </div>
            <h2 class="event-title">六爷的货摊</h2>
            <p class="event-text event-text--trade-intro">{{ eventText }}</p>
            <div class="trade-gold">
              <Jx3Icons name="gold" :size="20" />
              <span>持有：{{ formatGold(gameState.gold) }}</span>
            </div>
            <div class="trade-panels">
              <div class="trade-panel trade-panel--sell jx3-panel">
                <h3 class="trade-panel-title">出售给六爷</h3>
                <div class="trade-list">
                  <div v-for="opt in merchantSellOptions" :key="opt.id" class="trade-row">
                    <span class="trade-row-name">{{ merchantItemName(opt) }}</span>
                    <span class="trade-row-price">+{{ opt.goldDelta }} 金</span>
                    <button type="button" class="jx3-btn trade-row-btn" @click="chooseOption(opt)">出售</button>
                  </div>
                  <p v-if="!merchantSellOptions.length" class="trade-empty">暂无可出售的货物。</p>
                </div>
              </div>
              <div class="trade-panel trade-panel--buy jx3-panel">
                <h3 class="trade-panel-title">向六爷购买</h3>
                <div class="trade-list">
                  <div v-for="opt in merchantBuyOptions" :key="opt.id" class="trade-row">
                    <span class="trade-row-name">{{ merchantItemName(opt) }}</span>
                    <span class="trade-row-price">{{ -((opt.goldDelta ?? 0)) }} 金</span>
                    <button type="button" class="jx3-btn trade-row-btn" @click="chooseOption(opt)">购买</button>
                  </div>
                  <p v-if="!merchantBuyOptions.length" class="trade-empty">暂无想买的。</p>
                </div>
              </div>
            </div>
            <div class="trade-footer">
              <button v-if="merchantBackOption" type="button" class="jx3-btn trade-back-btn" @click="chooseOption(merchantBackOption)">
                改日再说
              </button>
            </div>
          </template>
          <!-- 普通事件界面 -->
          <template v-else>
            <div class="event-card-ornament">
              <svg width="100%" height="12" viewBox="0 0 320 12">
                <line x1="0" y1="6" x2="140" y2="6" stroke="currentColor" stroke-width="0.8" opacity="0.6" />
                <polygon points="160,1 167,6 160,11 153,6" fill="currentColor" opacity="0.9" />
                <line x1="180" y1="6" x2="320" y2="6" stroke="currentColor" stroke-width="0.8" opacity="0.6" />
              </svg>
            </div>
            <h2 v-if="eventTitle" class="event-title">{{ eventTitle }}</h2>
            <div v-if="eventIllustrationUrl" class="event-illustration">
              <img :src="eventIllustrationUrl" alt="" class="event-illustration-img" />
            </div>
            <div class="event-text-wrap">
              <span class="event-text-bar event-text-bar-l"><svg viewBox="0 0 8 80"><line x1="4" y1="0" x2="4" y2="80" stroke="currentColor" stroke-width="0.8" opacity="0.5"/><circle cx="4" cy="40" r="2" fill="currentColor" opacity="0.4"/></svg></span>
              <p class="event-text">{{ eventText }}</p>
              <p v-if="isDailyOpener && dailyOpenerStateLines.length" class="event-text daily-state">{{ dailyOpenerStateLines.join(' ') }}</p>
              <span class="event-text-bar event-text-bar-r"><svg viewBox="0 0 8 80"><line x1="4" y1="0" x2="4" y2="80" stroke="currentColor" stroke-width="0.8" opacity="0.5"/><circle cx="4" cy="40" r="2" fill="currentColor" opacity="0.4"/></svg></span>
            </div>
            <div v-if="postEventFeedbackLines.length" class="post-event-feedback">
              <p class="post-event-feedback-title">本次结算</p>
              <p class="post-event-feedback-lines">{{ postEventFeedbackLines.join('，') }}</p>
              <button type="button" class="option-btn continue-btn jx3-btn-primary" @click="confirmPostEventFeedback">继续</button>
            </div>
            <div v-else-if="rollResult" class="roll-result">
              <div class="dice">
                骰子: {{ rollResult.dice }} + 体型{{ rollResult.bodyBonus }} + 门派{{ rollResult.factionBonus }}
                <template v-if="rollResult.homeBonus !== 0">
                  {{ rollResult.homeBonus >= 0 ? '+' : '' }}建筑{{ rollResult.homeBonus }}
                </template>
                <template v-if="rollResult.statBonus !== 0">
                  {{ rollResult.statBonus >= 0 ? '+' : '' }}属性{{ rollResult.statBonus }}
                </template>
                <template v-if="rollResult.partyBonus !== 0">
                  {{ rollResult.partyBonus >= 0 ? '+' : '' }}队友{{ rollResult.partyBonus }}
                </template>
                <template v-if="pendingRollOption?.roll && rollResult.otherBonus !== 0">
                  {{ rollResult.otherBonus >= 0 ? '+' : '' }}体力/心情修正{{ rollResult.otherBonus }}
                </template>
                = {{ rollResult.total }}
              </div>
              <div v-if="pendingRollOption?.roll" class="dc">目标值 DC {{ pendingRollOption.roll.dc }}</div>
              <div class="degree" :class="rollResult.degree">
                {{ degreeText(rollResult.degree) }} {{ rollResult.success ? '成功' : '失败' }}
              </div>
              <p v-if="rollResult" class="roll-feedback">
                {{ rollResult.success ? (pendingRollOption?.successFeedbackText || '事遂人愿，心情好了些，体力也恢复了一点。') : (pendingRollOption?.failFeedbackText || '时运不济，你有些沮丧，人也更累了。') }}
              </p>
              <p v-if="rollEffectSummaryLines.length" class="roll-effect-summary">
                {{ rollEffectSummaryLines.join('，') }}
              </p>
              <p v-if="cultivationLevelUpMsg" class="cultivation-levelup">{{ cultivationLevelUpMsg }}</p>
              <button class="option-btn continue-btn jx3-btn-primary" @click="confirmRollContinue">继续</button>
            </div>
            <div v-else class="options">
              <template v-if="isGiftEvent">
                <button
                  v-if="giftNpc?.favoriteItemId && getInventoryItemCount(giftNpc.favoriteItemId) >= 1"
                  type="button"
                  class="option-btn"
                  @click="handleGiftGiveFavorite"
                >
                  <span class="option-arrow">▶</span> 送上{{ giftFavoriteItemName }}
                </button>
                <button type="button" class="option-btn" @click="router.push('/social')">
                  <span class="option-arrow">▶</span> 返回
                </button>
              </template>
              <template v-else-if="isInviteParty">
                <button type="button" class="option-btn" @click="handleInvitePartyConfirm">
                  <span class="option-arrow">▶</span> {{ invitePartyNpc ? (invitePartyAccepted ? '好。' : '……好吧。') : '返回社交' }}
                </button>
              </template>
              <template v-else-if="isDailyOpener">
                <button
                  v-for="(item, idx) in dailyOpenerDisplayOptions"
                  :key="item.opt ? item.opt.id : 'visit_' + item.eventId + '_' + idx"
                  class="option-btn"
                  @click="item.isNpcVisit ? goToEvent(item.eventId) : chooseOption(item.opt!)"
                >
                  <span class="option-arrow">▶</span> {{ item.isNpcVisit ? item.text : getOptionDisplayText(item.opt!) }}
                </button>
              </template>
              <template v-else>
                <button
                  v-for="opt in visibleOptions"
                  :key="opt.id"
                  class="option-btn"
                  @click="chooseOption(opt)"
                >
                  <span class="option-arrow">▶</span> {{ getOptionDisplayText(opt) }}
                </button>
              </template>
            </div>
          </template>
        </div>
      </PanelFrame>
    </template>
    <template v-else>
      <p class="event-empty">事件不存在或已结束。</p>
      <button class="jx3-btn" @click="$router.push('/daily')">返回每日</button>
    </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { EventDef, EventOption, NpcDef, GiftDialogueKey } from '@/types'
import { getEvent, getOptionsForEvent, applyOptionEffects, getNextEventId } from '@/systems/eventEngine'
import { performRoll } from '@/systems/roll'
import { gameState, setDay, setAttributes, getRawState, setGameState, getAttributes, addGold, addToParty, getInventoryItemCount, addBuff, getBuildingLevel, getDailyEventsRemaining, incrementDailyEventsUsed, consumeAllDailyEvents, addDailyNpcTalk, resetDailyTracking, awardCultivationExp, addRecentEventId, getRecentEventIds, getParty } from '@/state/gameState'
import { ROLL_STAT_LABELS } from '@/types'
import { checkAchievements, incrementRollCount } from '@/systems/achievement'
import { addFlag, getFlags, setLastPddDeliveryBadRate, getLastPddDeliveryBadRate, clearLastPddDeliveryBadRate } from '@/state/gameState'
import { getNpcAffection, getInviteDialogueKey, pickInviteDialogueLine, resolveInviteDialogue } from '@/systems/npc'
import { getBuffDisplayName } from '@/constants/buffs'
import { getActiveBuffs } from '@/state/gameState'
import npcsData from '@/../data/npcs.json'
import { applyDailyOutput, applyDailyConsumption } from '@/systems/daily'
import { applyDeliveriesForDay, applyDeliveriesForToday } from '@/systems/delivery'
import { getEndingEventId, MAX_DAY } from '@/systems/ending'
import { generateMailForDay } from '@/systems/mailbox'
import PanelFrame from '@/components/PanelFrame.vue'
import Jx3Icons from '@/components/Jx3Icons.vue'
import itemsData from '@/../data/items.json'
import extremeWeatherDialogueData from '@/../data/extremeWeatherDialogue.json'

const itemNameMap = new Map((itemsData as { id: string; name: string }[]).map(i => [i.id, i.name]))
const extremeWeatherDialogue = extremeWeatherDialogueData as Record<string, Record<string, Record<string, string[]>>>
const npcsList = npcsData as NpcDef[]

/** 养成属性键 -> 中文（用于骰点结果区效果摘要） */
const ATTRIBUTE_LABELS: Record<string, string> = {
  health: '生命',
  mood: '心情',
  hunger: '饥饿',
  energy: '体力',
  morality: '道德'
}

function formatAttributeDelta(delta: Partial<Record<string, number>>): string[] {
  if (!delta || !Object.keys(delta).length) return []
  return Object.entries(delta)
    .filter(([, v]) => v != null && v !== 0)
    .map(([k, v]) => `${ATTRIBUTE_LABELS[k] ?? k} ${v >= 0 ? '+' : ''}${v}`)
}

/** 根据选项与成功/失败，生成将在点击「继续」后生效的收益/惩罚摘要（用于骰点结果区展示） */
function getRollEffectSummaryLines(opt: EventOption, success: boolean): string[] {
  const lines: string[] = []
  if (success) {
    const attrMerged: Record<string, number> = {}
    if (opt.attributeDelta) Object.entries(opt.attributeDelta).forEach(([k, v]) => { if (v != null) attrMerged[k] = (attrMerged[k] ?? 0) + v })
    if (opt.onSuccessAttributeDelta) Object.entries(opt.onSuccessAttributeDelta).forEach(([k, v]) => { if (v != null) attrMerged[k] = (attrMerged[k] ?? 0) + v })
    lines.push(...formatAttributeDelta(attrMerged))
    const gold = (opt.goldDelta ?? 0) + (opt.onSuccessGoldDelta ?? 0)
    if (gold !== 0) lines.push(`金 ${gold >= 0 ? '+' : ''}${gold}`)
    const yuan = (opt.yuanDelta ?? 0) + (opt.onSuccessYuanDelta ?? 0)
    if (yuan !== 0) lines.push(`元 ${yuan >= 0 ? '+' : ''}${yuan}`)
    const rewards = [...(opt.reward ?? []), ...(opt.onSuccessReward ?? [])]
    rewards.forEach(({ itemId, count }) => {
      const name = itemNameMap.get(itemId) ?? itemId
      lines.push(`获得 ${name}×${count}`)
    })
  } else {
    lines.push(...formatAttributeDelta(opt.onFailAttributeDelta))
    if (opt.onFailGoldDelta && opt.onFailGoldDelta !== 0) lines.push(`金 ${opt.onFailGoldDelta >= 0 ? '+' : ''}${opt.onFailGoldDelta}`)
    if (opt.onFailYuanDelta && opt.onFailYuanDelta !== 0) lines.push(`元 ${opt.onFailYuanDelta >= 0 ? '+' : ''}${opt.onFailYuanDelta}`)
    opt.onFailCost?.forEach(({ itemId, count }) => {
      const name = itemNameMap.get(itemId) ?? itemId
      lines.push(`失去 ${name}×${count}`)
    })
  }
  return lines
}

/** 无 roll 选项的完整效果摘要（事件结束后展示奖励/惩罚） */
function getOptionEffectSummaryLines(opt: EventOption): string[] {
  const lines: string[] = []
  lines.push(...formatAttributeDelta(opt.attributeDelta ?? {}))
  if (opt.goldDelta != null && opt.goldDelta !== 0) lines.push(`金 ${opt.goldDelta >= 0 ? '+' : ''}${opt.goldDelta}`)
  if (opt.yuanDelta != null && opt.yuanDelta !== 0) lines.push(`元 ${opt.yuanDelta >= 0 ? '+' : ''}${opt.yuanDelta}`)
  opt.reward?.forEach(({ itemId, count }) => {
    const name = itemNameMap.get(itemId) ?? itemId
    lines.push(`获得 ${name}×${count}`)
  })
  opt.cost?.forEach(({ itemId, count }) => {
    const name = itemNameMap.get(itemId) ?? itemId
    lines.push(`失去 ${name}×${count}`)
  })
  return lines
}

/** 门派心念事件的效果摘要（合并选项效果 + applyFactionSpecialReward 奖励） */
function getFactionSpecialEffectSummary(opt?: EventOption): string[] {
  const lines: string[] = []
  const attrMerged: Record<string, number> = { mood: 8, energy: 5 }
  if (opt) {
    if (opt.attributeDelta) Object.entries(opt.attributeDelta).forEach(([k, v]) => { if (v != null) attrMerged[k] = (attrMerged[k] ?? 0) + v })
    if (opt.onSuccessAttributeDelta) Object.entries(opt.onSuccessAttributeDelta).forEach(([k, v]) => { if (v != null) attrMerged[k] = (attrMerged[k] ?? 0) + v })
  }
  lines.push(...formatAttributeDelta(attrMerged))
  let gold = 80
  if (opt) gold += (opt.goldDelta ?? 0) + (opt.onSuccessGoldDelta ?? 0)
  if (gold !== 0) lines.push(`金 +${gold}`)
  if (opt) {
    const yuan = (opt.yuanDelta ?? 0) + (opt.onSuccessYuanDelta ?? 0)
    if (yuan !== 0) lines.push(`元 ${yuan >= 0 ? '+' : ''}${yuan}`)
    const rewards = [...(opt.reward ?? []), ...(opt.onSuccessReward ?? [])]
    rewards.forEach(({ itemId, count }) => {
      const name = itemNameMap.get(itemId) ?? itemId
      lines.push(`获得 ${name}×${count}`)
    })
  }
  const m = eventId.value.match(/^event_(\w+)_special_(\d+)$/)
  if (m) {
    const buffTag = `${m[1]}_${m[2]}`
    lines.push(`获得 buff：${getBuffDisplayName(buffTag)}`)
  }
  return lines
}

/** 末世前：生机勃勃、生活气息的开场池 */
const DAILY_OPENER_PRE_IDS = ['event_daily_opener_pre_1', 'event_daily_opener_pre_2', 'event_daily_opener_pre_3', 'event_daily_opener_pre_4', 'event_daily_opener_pre_5', 'event_daily_opener_pre_6']
/** 末世后：当日开场事件 id 池 */
const DAILY_OPENER_IDS = ['event_daily_opener_1', 'event_daily_opener_2', 'event_daily_opener_3', 'event_daily_opener_4', 'event_daily_opener_5', 'event_daily_opener_6', 'event_daily_opener_7', 'event_daily_opener_8']
const DAILY_OPENER_RE = /^event_daily_opener(_pre)?_\d+$/

const route = useRoute()
const router = useRouter()

const eventId = computed(() => (route.query.eventId as string) || '')

/** 事件来源：daily = 今日行动批次，social = 社交交谈（影响 event_day_end 后的行为） */
const eventSource = computed(() => (route.query.source as string) || undefined)

const REDIRECT_ONLY_IDS = new Set(['event_daily_entry', 'event_open_chest', 'event_advance_day'])
const isRedirectingEvent = computed(() =>
  REDIRECT_ONLY_IDS.has(eventId.value) || /^event_\w+_daily$/.test(eventId.value)
)

/** 送礼事件用：当前要送礼的 NPC（由 query.npcId 决定） */
const giftNpcId = computed(() => (route.query.npcId as string) || '')
const giftNpc = computed(() => giftNpcId.value ? npcsList.find(n => n.id === giftNpcId.value) ?? null : null)
const isGiftEvent = computed(() => eventId.value === 'event_gift' && !!giftNpcId.value)

/** 送礼时按好感档位取对话 key：0–20 Low, 21–50 Mid, 51–80 High, 81+ Highest */
function getGiftDialogueKey(affection: number): GiftDialogueKey {
  if (affection >= 81) return 'giftAcceptHighest'
  if (affection >= 51) return 'giftAcceptHigh'
  if (affection >= 21) return 'giftAcceptMid'
  return 'giftAcceptLow'
}

const currentEvent = computed(() => {
  const ev = getEvent(eventId.value)
  if (ev) return ev
  if (eventId.value === 'event_gift' && giftNpc.value) {
    return { id: 'event_gift', title: `给${giftNpc.value.name}送礼`, text: '' } as EventDef
  }
  return undefined
})
const visibleOptions = computed(() => getOptionsForEvent(eventId.value))

/** 当前事件关联的 NPC id（hub / 队友 / 送礼），用于选项文案按好感度变化 */
const contextNpcId = computed(() => {
  const hubNpc = NPC_HUB_TO_NPC[eventId.value]
  if (hubNpc) return hubNpc
  const party = gameState.value.party ?? []
  if (party.length > 0) return party[0]
  if (giftNpcId.value) return giftNpcId.value
  return null
})

/** 根据养成属性与 NPC 好感度解析选项展示文案 */
function getOptionDisplayText(opt: EventOption): string {
  const attrs = gameState.value.attributes ?? {}
  const energy = attrs.energy ?? 100
  const mood = attrs.mood ?? 80
  const health = attrs.health ?? 100
  const hunger = attrs.hunger ?? 80
  const morality = attrs.morality ?? 50
  const npcId = contextNpcId.value
  if (npcId && opt.textByAffection) {
    const aff = getNpcAffection(npcId) ?? 0
    const tier = aff >= 51 ? 'high' : aff >= 21 ? 'mid' : 'low'
    const variant = opt.textByAffection[tier as keyof typeof opt.textByAffection]
    if (variant) return variant
  }
  if (opt.textIfLowEnergy && energy < 30) return opt.textIfLowEnergy
  if (opt.textIfLowMood && mood < 40) return opt.textIfLowMood
  if (opt.textIfLowHealth && health < 50) return opt.textIfLowHealth
  if (opt.textIfLowHunger && hunger < 40) return opt.textIfLowHunger
  if (opt.textIfHighMorality && morality >= 70) return opt.textIfHighMorality
  if (opt.textIfLowMorality && morality <= 30) return opt.textIfLowMorality
  return opt.text
}

const isMerchantTrade = computed(() => eventId.value === 'event_merchant_trade')

const invitePartyNpcId = computed(() => (route.query.npcId as string) || '')
const invitePartyNpc = computed(() => invitePartyNpcId.value ? npcsList.find(n => n.id === invitePartyNpcId.value) ?? null : null)
const isInviteParty = computed(() => eventId.value === 'event_invite_party')
const invitePartyAccepted = computed(() => {
  const npc = invitePartyNpc.value
  if (!npc) return false
  const min = npc.inviteAcceptMin ?? 101
  return (getNpcAffection(npc.id) ?? 0) >= min
})
const invitePartyDialogueKey = computed(() => getInviteDialogueKey(getNpcAffection(invitePartyNpcId.value) ?? 0, invitePartyAccepted.value))

const inviteDisplayPlayerIntro = ref('')
const inviteDisplayNpcLine = ref('')

function getDefaultPlayerIntroTemplate(key: string): string {
  const isAccept = key.startsWith('accept')
  return isAccept ? '你邀请【名字】一起行动。' : '你向【名字】提出同行。'
}

watch([eventId, invitePartyNpcId], () => {
  if (!isInviteParty.value || !invitePartyNpc.value) {
    inviteDisplayPlayerIntro.value = ''
    inviteDisplayNpcLine.value = ''
    return
  }
  const npc = invitePartyNpc.value
  const accepted = invitePartyAccepted.value
  const key = invitePartyDialogueKey.value
  const playerLine = pickInviteDialogueLine(npc.invitePlayerIntros?.[key], getDefaultPlayerIntroTemplate(key))
  inviteDisplayPlayerIntro.value = playerLine.replace(/【名字】/g, npc.name)
  inviteDisplayNpcLine.value = resolveInviteDialogue(npc.inviteDialogues as Record<string, string | string[] | undefined>, key, accepted)
}, { immediate: true })
const merchantSellOptions = computed(() =>
  visibleOptions.value.filter(opt => opt.cost?.length && (opt.goldDelta ?? 0) > 0)
)
const merchantBuyOptions = computed(() =>
  visibleOptions.value.filter(opt => opt.reward?.length && (opt.goldDelta ?? 0) < 0)
)
const merchantBackOption = computed(() =>
  visibleOptions.value.find(opt => opt.id === 'back')
)

/** 送礼事件：当前 NPC 喜好物在界面上的名称 */
const giftFavoriteItemName = computed(() => {
  const npc = giftNpc.value
  if (!npc?.favoriteItemId) return ''
  return itemNameMap.get(npc.favoriteItemId) ?? npc.favoriteItemId
})

/** 送礼事件：点击「送上喜好物」时扣物、加好感并跳转 */
function handleGiftGiveFavorite() {
  const npc = giftNpc.value
  if (!npc?.favoriteItemId || getInventoryItemCount(npc.favoriteItemId) < 1) return
  const aff = getNpcAffection(npc.id) ?? 0
  const key = getGiftDialogueKey(aff)
  const delta = key === 'giftAcceptHighest' ? 12 : key === 'giftAcceptHigh' ? 10 : key === 'giftAcceptMid' ? 7 : 5
  const opt: EventOption = {
    id: 'give_favorite',
    text: '',
    cost: [{ itemId: npc.favoriteItemId, count: 1 }],
    npcAffection: [{ npcId: npc.id, delta }],
    nextEventId: 'event_day_end'
  }
  applyOptionEffects(opt)
  checkAchievements()
  addFlag('gift_favorite_given_' + npc.id)
  router.replace({ query: { ...route.query, eventId: 'event_day_end' } })
}

function merchantItemName(opt: EventOption): string {
  if (opt.cost?.length) return itemNameMap.get(opt.cost[0].itemId) ?? opt.cost[0].itemId
  if (opt.reward?.length) return itemNameMap.get(opt.reward[0].itemId) ?? opt.reward[0].itemId
  return opt.text
}

function formatGold(g: number): string {
  if (g >= 10000) {
    const brick = Math.floor(g / 10000)
    const rest = g % 10000
    return rest > 0 ? `${brick}砖${rest}金` : `${brick}砖`
  }
  return `${g}金`
}

// 每日行动事件根据当前天数显示标题
const eventTitle = computed(() => {
  const ev = currentEvent.value
  if (!ev) return ''
  if (eventId.value === 'event_daily_npc_summary') return '今日小结'
  if (eventId.value === 'event_day_minus3_choice' || DAILY_OPENER_RE.test(eventId.value)) {
    const d = gameState.value.day
    if (d < 0) return `末世前第${-d}天`
    if (d === 0) return '末世降临日'
    return `末世后第${d}天`
  }
  return ev.title ?? ''
})

const ASSETS_BASE = typeof import.meta.env?.BASE_URL === 'string' ? import.meta.env.BASE_URL : '/'
const eventScreenBgStyle = computed(() => {
  const id = eventId.value
  const pre = gameState.value.day < 0
  if (id.startsWith('event_toilet_')) {
    return { backgroundImage: `url(${ASSETS_BASE}assets/bg/toilet.jpg)` }
  }
  const file = pre ? 'event-pre.jpg' : 'event.jpg'
  return { backgroundImage: `url(${ASSETS_BASE}assets/bg/${file})` }
})
const ILLUSTRATION_PLACEHOLDER = `${ASSETS_BASE}assets/placeholder.png`
const ILLUSTRATION_PRE_PLACEHOLDER = `${ASSETS_BASE}assets/events/daily-pre.jpg`
const ILLUSTRATION_BY_CATEGORY: Record<string, string> = {
  mainline: `${ASSETS_BASE}assets/events/mainline.jpg`,
  daily: `${ASSETS_BASE}assets/events/daily.jpg`,
  explore: `${ASSETS_BASE}assets/events/explore.jpg`,
  invite: `${ASSETS_BASE}assets/events/invite.jpg`,
  toilet: `${ASSETS_BASE}assets/events/toilet.jpg`
}
function getIllustrationCategory(id: string): string | null {
  if (id.startsWith('event_mainline_')) return 'mainline'
  if (DAILY_OPENER_RE.test(id)) return 'daily'
  if (id === 'event_invite_party' || id === 'event_gift') return 'invite'
  if (id.startsWith('event_explore') || id.startsWith('event_open_chest') || id.startsWith('event_combat_') || id.startsWith('event_extreme_') || id.startsWith('event_post_')) return 'explore'
  if (id.startsWith('event_toilet_')) return 'toilet'
  return null
}
const eventIllustrationUrl = computed(() => {
  const ev = currentEvent.value
  const isPre = gameState.value.day < 0
  if (!ev) return ''
  if (ev.illustration && !isPre) {
    const path = ev.illustration.replace(/^\//, '')
    return ev.illustration.startsWith('http') ? ev.illustration : ASSETS_BASE + path
  }
  if (isPre) return ILLUSTRATION_PRE_PLACEHOLDER
  const cat = getIllustrationCategory(eventId.value)
  if (cat && ILLUSTRATION_BY_CATEGORY[cat]) return ILLUSTRATION_BY_CATEGORY[cat]
  return ILLUSTRATION_PLACEHOLDER
})

// 「一日将尽」文案随当前天数变化，明日 = day+1
// 「拼夕夕到货」文案随幸运检定不良品率变化
const eventText = computed(() => {
  const ev = currentEvent.value
  if (!ev) return ''
  if (isInviteParty.value && invitePartyNpc.value) {
    return `${inviteDisplayPlayerIntro.value}\n\n${invitePartyNpc.value.name}：「${inviteDisplayNpcLine.value}」`
  }
  if (isGiftEvent.value && giftNpc.value) {
    const aff = getNpcAffection(giftNpc.value.id) ?? 0
    const key = getGiftDialogueKey(aff)
    const dialogues = giftNpc.value.giftDialogues
    const line = (dialogues && dialogues[key]) || '对方收下了，向你道谢。'
    return `你拿出礼物递过去。\n\n${giftNpc.value.name}：「${line}」`
  }
  if (eventId.value === 'event_daily_npc_summary') {
    const log = getRawState().dailyNpcTalkLog ?? []
    if (log.length === 0) return '今日没有与谁深谈。'
    const totalGain = log.reduce((s, e) => s + e.affectionGained, 0)
    if (log.length === 1) {
      const { npcName, affectionGained } = log[0]
      return `今天一天都在和${npcName}在一起。总计好感度 +${affectionGained}。`
    }
    const names = log.map(e => e.npcName).join('、')
    const lines = log.map(e => `${e.npcName} 好感度 +${e.affectionGained}`)
    return `今天分别和${names}聊了聊。${lines.join('，')}，总计 +${totalGain}。`
  }
  if (eventId.value === 'event_day_end') {
    const next = gameState.value.day + 1
    let tomorrowLabel: string
    if (next < 0) tomorrowLabel = `末世前第${-next}日`
    else if (next === 0) tomorrowLabel = '末世降临日'
    else tomorrowLabel = `末世后第${next}日`
    return `今天能做的都做了。明天是${tomorrowLabel}——能多囤一点是一点，能多撑一天是一天。`
  }
  if (eventId.value === 'event_pdd_arrival') {
    const badRate = getLastPddDeliveryBadRate()
    const pct = badRate != null ? Math.round(badRate * 100) : 10
    const qualityDesc = pct <= 5 ? '品相不错，几乎没坏件。' : pct <= 10 ? '大部分能用，少量看着不太靠谱。' : pct <= 15 ? '开箱一看，有一小部分明显是残次品。' : '开箱一看，不少东西看着就不太靠谱，拼夕夕名不虚传。'
    return `你的拼夕夕快递到了。${qualityDesc}\n\n幸运检定结果：约 ${pct}% 不良品率，其余已收入背包。`
  }
  if (eventId.value === 'event_day0_pdd_fail') {
    const d = gameState.value.day
    if (d > 0) {
      return `末世已经降临。那些拼夕夕的快递再也送不到了，钱打了水漂。\n\n你看着订单界面，状态还停在「运输中」——只是再也不会更新了。`
    }
  }
  const hubNpcId = NPC_HUB_TO_NPC[eventId.value]
  if (hubNpcId) {
    const state = gameState.value
    const attrs = state.attributes ?? {}
    const health = attrs.health ?? 100
    const mood = attrs.mood ?? 80
    const lastVisit = state.lastNpcHubVisitDay?.[hubNpcId]
    const parts: string[] = []
    if (state.party?.includes(hubNpcId) && ev.textIfParty) parts.push(ev.textIfParty)
    if (health < 50 && ev.textIfLowHealth) parts.push(ev.textIfLowHealth)
    if (mood < 40 && ev.textIfLowMood) parts.push(ev.textIfLowMood)
    if (lastVisit != null && state.day - lastVisit >= 5 && ev.textIfLongAbsence) parts.push(ev.textIfLongAbsence)
    if (parts.length > 0) return parts.join('\n\n') + '\n\n' + ev.text
  }
  // 极端天气事件：有队友时展示同伴文案（由 watch 中随机取一条写入 pickedExtremeWeatherLine）
  if (EXTREME_WEATHER_IDS.includes(eventId.value as typeof EXTREME_WEATHER_IDS[number])) {
    const party = gameState.value.party ?? []
    if (party.length > 0 && pickedExtremeWeatherLine.value) return pickedExtremeWeatherLine.value
  }
  // 战斗结果事件（win/lose/rescued）：优先按队友 ID 取具名文案，再按好感档位
  const combatResultMatch = eventId.value.match(/^event_combat_.*_(win|lose|rescued)/)
  if (combatResultMatch) {
    const party = gameState.value.party ?? []
    if (party.length > 0) {
      const firstNpcId = party[0]
      const aff = getNpcAffection(firstNpcId) ?? 0
      const tier = aff >= 51 ? 'high' : aff >= 21 ? 'mid' : 'low'
      const byNpc = (ev as { textByNpcId?: Record<string, { low?: string; mid?: string; high?: string }> }).textByNpcId
      const npcTierText = byNpc?.[firstNpcId]?.[tier as 'low' | 'mid' | 'high']
      if (npcTierText) return npcTierText
      const byAff = ev.textPartyByAffection
      if (byAff) {
        const tierText = byAff[tier as keyof typeof byAff]
        if (tierText) return tierText
      }
      if (ev.textParty) return ev.textParty
    }
  }
  return ev.text
})

const isDailyOpener = computed(() => DAILY_OPENER_RE.test(eventId.value))

/** 每日开场时的「今日状态」段落（buff/体力/心情/钱/思念），2～4 句 */
const dailyOpenerStateLines = computed(() => {
  if (!isDailyOpener.value) return []
  const state = gameState.value
  const attrs = state.attributes
  const lines: string[] = []
  const buffs = getActiveBuffs()
  if (buffs.length > 0) {
    const name = getBuffDisplayName(buffs[0].effectTag)
    lines.push(`身上还带着【${name}】的余韵。`)
  }
  const energy = attrs.energy ?? 100
  if (energy >= 70) lines.push('体力还算充沛。')
  else if (energy >= 40) lines.push('身体有些沉。')
  else lines.push('浑身发沉，得省着用。')
  const mood = attrs.mood ?? 80
  if (mood >= 70) lines.push('心情不赖。')
  else if (mood >= 40) lines.push('说不上好也说不上坏。')
  else lines.push('心里堵得慌。')
  const gold = state.gold ?? 0
  lines.push(gold >= 10000 ? '兜里还有不少金。' : '手头金不宽裕。')
  const yuan = state.yuan ?? 0
  if (yuan >= 500) lines.push('钱还够。')
  else if (yuan < 100 && lines.length < 4) lines.push('钱见底了。')
  const known = state.knownNpcs ?? []
  const affection = state.npcAffection ?? {}
  const highAffectionNpc = npcsList.find(n => known.includes(n.id) && (affection[n.id] ?? 0) >= 50)
  if (highAffectionNpc) lines.push(`忽然想起【${highAffectionNpc.name}】……`)
  return lines.slice(0, 5)
})

const NPC_AFFECTION_MISS_THRESHOLD = 50

/** 高好感 NPC（可「先去看看」） */
const dailyOpenerNpcVisits = computed(() => {
  if (!isDailyOpener.value) return []
  const state = gameState.value
  const known = state.knownNpcs ?? []
  const affection = state.npcAffection ?? {}
  return npcsList
    .filter(n => known.includes(n.id) && (affection[n.id] ?? 0) >= NPC_AFFECTION_MISS_THRESHOLD)
    .map(n => ({ name: n.name, eventId: (n.eventIds && n.eventIds[0]) || '' }))
    .filter(x => x.eventId)
})

/** 每日开场时：正常选项 + 「先去看看 NPC」 */
const dailyOpenerDisplayOptions = computed(() => {
  const opts = visibleOptions.value
  if (!isDailyOpener.value) return opts.map(opt => ({ opt, isNpcVisit: false as const, eventId: '' }))
  const npcVisits = dailyOpenerNpcVisits.value.map(n => ({
    opt: null as EventOption | null,
    isNpcVisit: true as const,
    eventId: n.eventId,
    text: `先去看看【${n.name}】`
  }))
  return [
    ...opts.map(opt => ({ opt, isNpcVisit: false as const, eventId: '', text: opt.text })),
    ...npcVisits
  ]
})

function goToEvent(id: string) {
  router.replace({ query: { ...route.query, eventId: id } })
}

function handleInvitePartyConfirm() {
  if (invitePartyAccepted.value && invitePartyNpcId.value) {
    addToParty(invitePartyNpcId.value)
  }
  router.push('/social')
}

const rollResult = ref<ReturnType<typeof performRoll> | null>(null)
const pendingRollOption = ref<EventOption | null>(null)
/** 无 roll 选项应用效果后，展示本次奖励/惩罚再跳转 */
const postEventFeedbackLines = ref<string[]>([])
const pendingNextId = ref<string | undefined>(undefined)

/** 骰点结果区要展示的收益/惩罚摘要（成功或失败将生效的数值与物品） */
const rollEffectSummaryLines = computed(() => {
  const opt = pendingRollOption.value
  const result = rollResult.value
  if (!opt || !result) return []
  return getRollEffectSummaryLines(opt, result.success)
})

function degreeText(degree: string) {
  const m: Record<string, string> = {
    critical_success: '大成功',
    success: '成功',
    fail: '失败',
    critical_fail: '大失败'
  }
  return m[degree] ?? degree
}

function chooseOption(opt: EventOption) {
  let nextId: string | undefined
  const isDailyEntryNoRoll = eventId.value === 'event_day_minus3_choice' &&
    (opt.id === 'explore' || opt.id === 'rest' || opt.id === 'social' || opt.id === 'shop_focus' || opt.id.startsWith('branch_'))
  if (isDailyEntryNoRoll && opt.roll) {
    // 出门搜刮、在家歇一天、去附近转转、随机分支：切入时不骰点，直接进入对应事件
    applyOptionEffects(opt, true)
    nextId = opt.successEventId ?? opt.nextEventId
  } else if (opt.roll && (gameState.value.day < 0 || isFactionSpecialEvent(eventId.value) || isMerchantEvent(eventId.value) || isEndingEvent(eventId.value) || isToiletEvent(eventId.value))) {
    // 末世前三天不骰点；门派事件不骰点；游商六爷相关事件不骰点；结局结算不骰点；上厕所相关事件不骰点：均直接按成功处理
    applyOptionEffects(opt, true)
    nextId = getNextEventId(opt, true)
    if (isFactionSpecialEvent(eventId.value)) {
      const lines = getFactionSpecialEffectSummary(opt)
      if (lines.length > 0) {
        postEventFeedbackLines.value = lines
        pendingNextId.value = nextId
        return
      }
    }
  } else if (opt.roll) {
    const result = performRoll(gameState.value, opt.roll.type, opt.roll.dc)
    rollResult.value = result
    pendingRollOption.value = opt
    incrementRollCount()
    addFlag('first_roll_done')
    return
  } else {
    if (eventId.value === 'event_pdd_arrival') {
      clearLastPddDeliveryBadRate()
    }
    applyOptionEffects(opt)
    nextId = getNextEventId(opt)
    const effectLines = getOptionEffectSummaryLines(opt)
    if (isFactionSpecialEvent(eventId.value)) {
      effectLines.push(...getFactionSpecialEffectSummary())
    }
    if (effectLines.length > 0) {
      postEventFeedbackLines.value = effectLines
      pendingNextId.value = nextId
      return
    }
  }
  doNavigateAfterChoice(nextId)
}

/** 离开 NPC hub 链时把本次交谈获得的好感度写入 dailyNpcTalkLog，并清空 snapshot */
function flushNpcHubAffectionToDailyLog() {
  const snap = npcHubAffectionSnapshot.value
  if (!snap) return
  const state = getRawState()
  for (const npcId of Object.keys(snap)) {
    const before = snap[npcId] ?? 0
    const after = state.npcAffection?.[npcId] ?? 0
    const delta = after - before
    if (delta !== 0) {
      const npc = npcsList.find(n => n.id === npcId)
      addDailyNpcTalk(npcId, npc?.name ?? npcId, delta)
    }
  }
  npcHubAffectionSnapshot.value = null
}

function doNavigateAfterChoice(nextId?: string) {
  const id = nextId ?? pendingNextId.value
  if (id === undefined) {
    if (postEventFeedbackLines.value.length === 0) return
    router.push('/daily')
    return
  }
  // 从狗东到货事件点「继续」：执行与进入下一天相同的跳转（结局/主线/每日）
  if (id === 'event_after_jd_arrival') {
    redirectAfterDayAdvance(gameState.value.day)
    return
  }
  if (postEventFeedbackLines.value.length > 0) {
    postEventFeedbackLines.value = []
    pendingNextId.value = undefined
  }
  const nid = id
  if (isFactionSpecialEvent(eventId.value)) applyFactionSpecialReward()
  checkAchievements()
  if (getEvent(eventId.value)?.once) addFlag(eventId.value + '_done')
  let resolvedId = nid
  if (isFactionSpecialEvent(eventId.value) && resolvedId && FACTION_DAILY_EVENT_RE.test(resolvedId)) {
    resolvedId = 'event_day_end'
  }
  if (resolvedId === 'event_day_end') {
    const factionId = gameState.value.profile?.factionId
    const fromFactionSpecial = isFactionSpecialEvent(eventId.value)
    if (!fromFactionSpecial && factionId && FACTION_SPECIAL_FACTIONS.includes(factionId as typeof FACTION_SPECIAL_FACTIONS[number]) && Math.random() < FACTOR_DAYEND_CHANCE) {
      const ids = getFactionSpecialEventIds(factionId)
      resolvedId = ids[Math.floor(Math.random() * ids.length)]
    }
    if (resolvedId === 'event_day_end' && eventId.value !== 'event_daily_npc_summary') {
      if (eventSource.value === 'daily') {
        if (eventId.value === 'event_rest_home') {
          consumeAllDailyEvents()
          exploreQueue.value = []
        } else {
          incrementDailyEventsUsed()
        }
      }
      flushNpcHubAffectionToDailyLog()
      if (eventSource.value === 'social') {
        if (getDailyEventsRemaining() === 0 && (getRawState().dailyNpcTalkLog ?? []).length > 0) {
          router.replace({ query: { ...route.query, eventId: 'event_daily_npc_summary' } })
        } else {
          router.push('/daily')
        }
        return
      }
      if (eventSource.value === 'daily') {
        hadCombatFailure.value = false
        if (exploreQueue.value.length > 0) {
          const next = exploreQueue.value.shift()!
          addRecentEventId(next)
          router.replace({ query: { ...route.query, eventId: next } })
          return
        }
        if (getDailyEventsRemaining() === 0 && (getRawState().dailyNpcTalkLog ?? []).length > 0) {
          router.replace({ query: { ...route.query, eventId: 'event_daily_npc_summary' } })
          return
        }
        router.push('/daily')
        return
      }
    }
  }
  if (resolvedId === 'event_return_home') {
    flushNpcHubAffectionToDailyLog()
    const hubNpcId = NPC_HUB_TO_NPC[eventId.value]
    if (hubNpcId) {
      const state = getRawState()
      setGameState({ ...state, lastNpcHubVisitDay: { ...(state.lastNpcHubVisitDay ?? {}), [hubNpcId]: state.day } })
    }
    router.push('/home')
    return
  }
  if (resolvedId === 'event_combat_rescued_roll') {
    const party = getParty()
    if (party.length > 0) {
      const companionId = party[0].replace('npc_', '')
      resolvedId = `event_companion_rescue_${companionId}`
    } else {
      const rescuePool = [
        'event_combat_rescued_base_1', 'event_combat_rescued_base_2', 'event_combat_rescued_base_3', 'event_combat_rescued_base_4', 'event_combat_rescued_base_5',
        'event_combat_rescued_heterogen_1', 'event_combat_rescued_heterogen_2', 'event_combat_rescued_heterogen_3', 'event_combat_rescued_heterogen_4', 'event_combat_rescued_heterogen_5'
      ]
      resolvedId = rescuePool[Math.floor(Math.random() * rescuePool.length)]
    }
  }
  if (resolvedId === 'event_advance_day' && EXTREME_WEATHER_IDS.includes(eventId.value as typeof EXTREME_WEATHER_IDS[number])) {
    fromExtremeWeather.value = true
  }
  const NPC_ENCounter_IDS = ['event_npc_encounter_hexian', 'event_npc_encounter_doctor', 'event_npc_encounter_soldier', 'event_npc_encounter_baique', 'event_npc_encounter_jiangtang', 'event_npc_encounter_muqingrou', 'event_npc_encounter_kangyanbie', 'event_npc_encounter_yuejiahe', 'event_npc_encounter_fangziyou', 'event_npc_encounter_duanfangxun', 'event_npc_encounter_duanyan']
  if (resolvedId === 'event_daily_entry' && NPC_ENCounter_IDS.includes(eventId.value)) {
    fromNpcEncounter.value = true
  }
  if ((resolvedId === 'event_day_end' || resolvedId === 'event_hexian_hub') && /^event_hexian_r_lv\d+_\d+$/.test(eventId.value)) {
    addFlag('last_topic_hexian')
  }
  if ((resolvedId === 'event_day_end' || resolvedId === 'event_baique_hub') && /^event_baique_r_lv\d+_\d+$/.test(eventId.value)) {
    addFlag('last_topic_baique')
  }
  const leavingHubNpcId = NPC_HUB_TO_NPC[eventId.value]
  if (leavingHubNpcId && (resolvedId === 'event_day_end' || resolvedId === 'event_return_home' || !resolvedId)) {
    const state = getRawState()
    setGameState({
      ...state,
      lastNpcHubVisitDay: { ...(state.lastNpcHubVisitDay ?? {}), [leavingHubNpcId]: state.day }
    })
  }
  router.replace({ query: { ...route.query, eventId: resolvedId } })
}

function confirmPostEventFeedback() {
  const id = pendingNextId.value
  pendingNextId.value = undefined
  postEventFeedbackLines.value = []
  if (id !== undefined) doNavigateAfterChoice(id)
}

function confirmRollContinue() {
  const opt = pendingRollOption.value
  const result = rollResult.value
  if (!opt || !result || !opt.roll) return
  applyOptionEffects(opt, result.success)
  const expAmount = result.success ? 8 : 2
  const cultResult = awardCultivationExp(expAmount)
  if (cultResult.leveledUp) {
    const statLabel = cultResult.statGained ? (ROLL_STAT_LABELS[cultResult.statGained as keyof typeof ROLL_STAT_LABELS] ?? cultResult.statGained) : ''
    cultivationLevelUpMsg.value = `修为突破——${cultResult.levelName}！${statLabel ? `${statLabel}+1` : ''}`
  } else {
    cultivationLevelUpMsg.value = ''
  }
  if (isFactionSpecialEvent(eventId.value)) applyFactionSpecialReward()
  checkAchievements()
  let nextId = getNextEventId(opt, result.success)
  if (nextId == null && opt.roll) nextId = 'event_day_end'
  if (isFactionSpecialEvent(eventId.value) && nextId && FACTION_DAILY_EVENT_RE.test(nextId)) {
    nextId = 'event_day_end'
  }
  if (nextId === 'event_day_end') {
    const factionId = gameState.value.profile?.factionId
    const fromFactionSpecial = isFactionSpecialEvent(eventId.value)
    if (!fromFactionSpecial && factionId && FACTION_SPECIAL_FACTIONS.includes(factionId as typeof FACTION_SPECIAL_FACTIONS[number]) && Math.random() < FACTOR_DAYEND_CHANCE) {
      const ids = getFactionSpecialEventIds(factionId)
      nextId = ids[Math.floor(Math.random() * ids.length)]
    }
  }
  if (nextId === 'event_day_end' && eventId.value !== 'event_daily_npc_summary') {
    if (eventSource.value === 'daily') {
      if (eventId.value === 'event_rest_home') {
        consumeAllDailyEvents()
        exploreQueue.value = []
      } else {
        incrementDailyEventsUsed()
      }
    }
    flushNpcHubAffectionToDailyLog()
    if (eventSource.value === 'social') {
      pendingRollOption.value = null
      rollResult.value = null
      if (getDailyEventsRemaining() === 0 && (getRawState().dailyNpcTalkLog ?? []).length > 0) {
        router.replace({ query: { ...route.query, eventId: 'event_daily_npc_summary' } })
      } else {
        router.push('/daily')
      }
      return
    }
    if (eventSource.value === 'daily') {
      hadCombatFailure.value = false
      if (exploreQueue.value.length > 0) {
        const next = exploreQueue.value.shift()!
        addRecentEventId(next)
        pendingRollOption.value = null
        rollResult.value = null
        router.replace({ query: { ...route.query, eventId: next } })
        return
      }
      if (getDailyEventsRemaining() === 0 && (getRawState().dailyNpcTalkLog ?? []).length > 0) {
        nextId = 'event_daily_npc_summary'
      } else {
        pendingRollOption.value = null
        rollResult.value = null
        router.push('/daily')
        return
      }
    }
  }
  pendingRollOption.value = null
  rollResult.value = null
  if (nextId === 'event_combat_rescued_roll') {
    const party = getParty()
    if (party.length > 0) {
      const companionId = party[0].replace('npc_', '')
      nextId = `event_companion_rescue_${companionId}`
    } else {
      const rescuePool = [
        'event_combat_rescued_base_1', 'event_combat_rescued_base_2', 'event_combat_rescued_base_3', 'event_combat_rescued_base_4', 'event_combat_rescued_base_5',
        'event_combat_rescued_heterogen_1', 'event_combat_rescued_heterogen_2', 'event_combat_rescued_heterogen_3', 'event_combat_rescued_heterogen_4', 'event_combat_rescued_heterogen_5'
      ]
      nextId = rescuePool[Math.floor(Math.random() * rescuePool.length)]
    }
  }
  if (getEvent(eventId.value)?.once) addFlag(eventId.value + '_done')
  if (nextId === 'event_return_home') {
    router.push('/home')
    return
  }
  if (nextId) {
    router.replace({ query: { ...route.query, eventId: nextId } })
  } else {
    router.push('/daily')
  }
}

const EXPLORE_POOL = [
  'event_explore_supermarket',
  'event_explore_random_stash',
  'event_explore_random_danger',
  'event_explore_clinic',
  'event_explore_camp_ruins',
  'event_explore_wanderer',
  'event_explore_ambush',
  'event_explore_old_study',
  'event_explore_ruined_house',
  'event_explore_armory',
  'event_explore_demolition',
  'event_explore_find_water',
  'event_explore_wild_veg',
  'event_explore_library',
  'event_explore_rooftop_garden',
  'event_explore_tunnel',
  'event_explore_radio_signal',
  'event_explore_survivor_trade',
  'event_explore_factory',
  'event_explore_pharmacy',
  'event_explore_greenhouse',
  'event_explore_bunker',
  'event_explore_overpass',
  'event_explore_data_terminal',
  'event_explore_dark_tunnel',
  'event_explore_survivor_feast',
  'event_explore_scent_trail',
  'event_explore_system_resonance',
  'event_explore_radio_signal_item',
  'event_explore_overlook',
  'event_explore_campfire',
  // companion-exclusive (filtered by partyHas in filterEventPool)
  'event_companion_hexian_1', 'event_companion_hexian_2', 'event_companion_hexian_3',
  'event_companion_baique_1', 'event_companion_baique_2', 'event_companion_baique_3',
  'event_companion_jiangtang_1', 'event_companion_jiangtang_2', 'event_companion_jiangtang_3',
  'event_companion_muqingrou_1', 'event_companion_muqingrou_2', 'event_companion_muqingrou_3',
  'event_companion_kangyanbie_1', 'event_companion_kangyanbie_2', 'event_companion_kangyanbie_3',
  'event_companion_yuejiahe_1', 'event_companion_yuejiahe_2', 'event_companion_yuejiahe_3',
  'event_companion_fangziyou_1', 'event_companion_fangziyou_2', 'event_companion_fangziyou_3',
  'event_companion_duanfangxun_1', 'event_companion_duanfangxun_2', 'event_companion_duanfangxun_3',
  'event_companion_duanyan_1', 'event_companion_duanyan_2', 'event_companion_duanyan_3'
]

/** 末世后随机事件池（101 条）：与状态、属性、金钱、buff、背包、好感等差分 */
const POST_APOCALYPSE_RANDOM_POOL = Array.from({ length: 101 }, (_, i) => `event_post_${i + 1}`)

/** 战斗事件池：早期 0–14 天 */
const COMBAT_POOL_EARLY = [
  'event_combat_zombie_low_1', 'event_combat_zombie_low_2', 'event_combat_zombie_low_3', 'event_combat_zombie_low_4', 'event_combat_zombie_low_5',
  'event_combat_bad_low_1', 'event_combat_bad_low_2', 'event_combat_bad_low_3', 'event_combat_bad_low_4', 'event_combat_bad_low_5',
  'event_combat_good_survivors_1', 'event_combat_good_survivors_2', 'event_combat_good_heterogen_1', 'event_combat_good_heterogen_2'
]
/** 战斗事件池：中期 15–44 天 */
const COMBAT_POOL_MID = [
  ...COMBAT_POOL_EARLY,
  'event_combat_zombie_mid_1', 'event_combat_zombie_mid_2', 'event_combat_zombie_mid_3', 'event_combat_zombie_mid_4', 'event_combat_zombie_mid_5',
  'event_combat_heterogen_low_1', 'event_combat_heterogen_low_2', 'event_combat_heterogen_low_3', 'event_combat_heterogen_low_4', 'event_combat_heterogen_low_5',
  'event_combat_gang_robbery_1', 'event_combat_gang_robbery_2', 'event_combat_gang_robbery_3', 'event_combat_gang_robbery_4', 'event_combat_gang_robbery_5',
  'event_combat_scam_sympathy_1', 'event_combat_scam_sympathy_2', 'event_combat_scam_sympathy_3', 'event_combat_scam_sympathy_4', 'event_combat_scam_sympathy_5',
  'event_combat_good_survivors_3', 'event_combat_good_survivors_4', 'event_combat_good_survivors_5',
  'event_combat_good_heterogen_3', 'event_combat_good_heterogen_4', 'event_combat_good_heterogen_5'
]
/** 战斗事件池：后期 45–89 天 */
const COMBAT_POOL_LATE = [
  ...COMBAT_POOL_MID,
  'event_combat_zombie_high_1', 'event_combat_zombie_high_2', 'event_combat_zombie_high_3', 'event_combat_zombie_high_4', 'event_combat_zombie_high_5',
  'event_combat_heterogen_mid_1', 'event_combat_heterogen_mid_2', 'event_combat_heterogen_mid_3', 'event_combat_heterogen_mid_4', 'event_combat_heterogen_mid_5',
  'event_combat_heterogen_squad_1', 'event_combat_heterogen_squad_2', 'event_combat_heterogen_squad_3', 'event_combat_heterogen_squad_4', 'event_combat_heterogen_squad_5',
  'event_combat_beast_mutant_1', 'event_combat_beast_mutant_2', 'event_combat_beast_mutant_3', 'event_combat_beast_mutant_4', 'event_combat_beast_mutant_5'
]
/** 战斗事件池：终局 90+ 天 */
const COMBAT_POOL_END = [
  ...COMBAT_POOL_LATE,
  'event_combat_heterogen_high_1', 'event_combat_heterogen_high_2', 'event_combat_heterogen_high_3', 'event_combat_heterogen_high_4', 'event_combat_heterogen_high_5',
  'event_combat_zombie_king_1', 'event_combat_zombie_king_2', 'event_combat_zombie_king_3', 'event_combat_zombie_king_4', 'event_combat_zombie_king_5',
  'event_combat_zombie_horde_1', 'event_combat_zombie_horde_2', 'event_combat_zombie_horde_3', 'event_combat_zombie_horde_4', 'event_combat_zombie_horde_5',
  'event_combat_beast_horde_1', 'event_combat_beast_horde_2', 'event_combat_beast_horde_3', 'event_combat_beast_horde_4', 'event_combat_beast_horde_5'
]

function getCombatPoolForDay(day: number): string[] {
  if (day < 0) return []
  if (day >= 90) return COMBAT_POOL_END
  if (day >= 45) return COMBAT_POOL_LATE
  if (day >= 15) return COMBAT_POOL_MID
  return COMBAT_POOL_EARLY
}

/** 按事件的 dayRange、requireFaction、once、partyHas、recentEventIds 过滤事件池 */
function filterEventPool(pool: string[], day: number, factionId: string, flags: string[]): string[] {
  const recent = getRecentEventIds()
  const party = getParty()
  return pool.filter(id => {
    const ev = getEvent(id)
    if (!ev) return true
    if (ev.dayRange && (day < ev.dayRange[0] || day > ev.dayRange[1])) return false
    if (ev.requireFaction && factionId !== ev.requireFaction) return false
    if (ev.once && flags.includes(id + '_done')) return false
    if (ev.partyHas && !party.includes(ev.partyHas)) return false
    if (recent.includes(id)) return false
    return true
  })
}

/** 按事件的 weight（缺省 1）从池中权重随机抽取一个 id */
function pickWeightedFromPool(pool: string[]): string {
  if (!pool.length) return ''
  const weights = pool.map(id => getEvent(id)?.weight ?? 1)
  const total = weights.reduce((a, b) => a + b, 0)
  let r = Math.random() * total
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i]
    if (r <= 0) return pool[i]
  }
  return pool[pool.length - 1]
}

/** 有 20 条专属剧情门派的 id，探索/日结前随机触发用 */
const FACTION_SPECIAL_FACTIONS = ['tiance', 'chunyang', 'wanhua', 'shaolin', 'qixiu', 'cangjian', 'wudu', 'tangmen', 'mingjiao', 'gaibang', 'changge', 'penglai', 'yantianzong', 'daozong', 'duanshi', 'cangyun', 'badao', 'lingxuege', 'beitianyaozong', 'wanlingshanzhuang'] as const
function getFactionSpecialEventIds(factionId: string): string[] {
  return Array.from({ length: 20 }, (_, i) => `event_${factionId}_special_${i + 1}`)
}
/** 进入 event_day_end 前先触发一条随机门派剧情的概率 */
const FACTOR_DAYEND_CHANCE = 0.05
/** 探索池占位：抽中时解析为当前门派随机一条 special */
const FACTION_RANDOM_EXPLORE = 'event_faction_random'

const FACTION_SPECIAL_EVENT_RE = /^event_(tiance|chunyang|wanhua|shaolin|qixiu|cangjian|wudu|tangmen|mingjiao|gaibang|changge|penglai|yantianzong|daozong|duanshi|cangyun|badao|lingxuege|beitianyaozong|wanlingshanzhuang)_special_\d+$/
function isFactionSpecialEvent(eventId: string): boolean {
  return FACTION_SPECIAL_EVENT_RE.test(eventId)
}

/** 游商六爷相关事件：不骰点，直接按成功处理 */
function isMerchantEvent(eventId: string): boolean {
  return eventId === 'event_toilet_meet_merchant' || eventId === 'event_meet_merchant' ||
    /^event_merchant_/.test(eventId)
}

/** 结局相关事件：不骰点，直接按成功处理 */
function isEndingEvent(eventId: string): boolean {
  return eventId.startsWith('event_ending_') || eventId.startsWith('event_choice_ending_')
}

/** 上厕所相关事件：不骰点，直接按成功处理 */
function isToiletEvent(eventId: string): boolean {
  return eventId.startsWith('event_toilet_') || eventId === 'event_home_first_toilet'
}
/** 门派心念入口事件 id：进入时重定向到随机一条 special，不展示 20 选 1 菜单 */
const FACTION_DAILY_EVENT_RE = /^event_(tiance|chunyang|wanhua|shaolin|qixiu|cangjian|wudu|tangmen|mingjiao|gaibang|changge|penglai|yantianzong|daozong|duanshi|cangyun|badao|lingxuege|beitianyaozong|wanlingshanzhuang)_daily$/
/** 门派心念事件完成时的收益：心情+8、体力+5、金+80（心念通达，略振精神） */
function applyFactionSpecialReward() {
  const attrs = getAttributes()
  setAttributes({
    mood: Math.min(100, (attrs.mood ?? 0) + 8),
    energy: Math.min(100, (attrs.energy ?? 0) + 5)
  })
  addGold(80)
  const m = eventId.value.match(/^event_(\w+)_special_(\d+)$/)
  if (m) {
    const buffTag = `${m[1]}_${m[2]}`
    addBuff(buffTag, 2)
  }
}

const OPEN_CHEST_POOL = ['event_open_chest_1', 'event_open_chest_2', 'event_open_chest_3', 'event_open_chest_4', 'event_open_chest_5', 'event_open_chest_6', 'event_open_chest_7', 'event_open_chest_8', 'event_open_chest_9', 'event_open_chest_10']

/** 从极端天气事件点「继续」进入 event_advance_day 时不再二次判定极端天气，直接推进日期 */
const fromExtremeWeather = ref(false)
const fromNpcEncounter = ref(false)
/** 本批次中是否发生过战斗失败（任一 *_lose 或重伤链），用于今日行动时提前结束当天 */
const hadCombatFailure = ref(false)
const exploreQueue = ref<string[]>([])
/** 进入 NPC hub 时记录的好感度，用于离开时计算本次交谈获得的好感并写入 dailyNpcTalkLog */
const npcHubAffectionSnapshot = ref<Record<string, number> | null>(null)
/** 极端天气事件有队友时，随机抽中的一条同伴文案（避免 computed 重算时换句） */
const pickedExtremeWeatherLine = ref('')
/** 修为升级提示（在骰点结果区或后结算区追加显示） */
const cultivationLevelUpMsg = ref('')
const EXTREME_WEATHER_CHANCE = 0.18
const EXTREME_WEATHER_IDS = ['event_extreme_cold', 'event_extreme_heat', 'event_extreme_hail', 'event_extreme_typhoon', 'event_extreme_rain', 'event_extreme_fog', 'event_extreme_sand', 'event_extreme_storm', 'event_extreme_snow', 'event_extreme_drought'] as const
const EXTREME_EFFECT_TAGS: Record<string, string> = {
  event_extreme_cold: 'extreme_cold',
  event_extreme_heat: 'extreme_heat',
  event_extreme_hail: 'extreme_hail',
  event_extreme_typhoon: 'extreme_typhoon',
  event_extreme_rain: 'extreme_rain',
  event_extreme_fog: 'extreme_fog',
  event_extreme_sand: 'extreme_sand',
  event_extreme_storm: 'extreme_storm',
  event_extreme_snow: 'extreme_snow',
  event_extreme_drought: 'extreme_drought'
}

const NPC_HUB_TO_NPC: Record<string, string> = {
  event_hexian_hub: 'npc_hexian',
  event_baique_hub: 'npc_baique',
  event_jiangtang_hub: 'npc_jiangtang',
  event_muqingrou_hub: 'npc_muqingrou',
  event_kangyanbie_hub: 'npc_kangyanbie',
  event_yuejiahe_hub: 'npc_yuejiahe',
  event_fangziyou_hub: 'npc_fangziyou',
  event_duanfangxun_hub: 'npc_duanfangxun',
  event_duanyan_hub: 'npc_duanyan'
}

// 每日行动入口：进入 event_daily_entry 时重定向到随机开场事件；开木箱重定向到随机结果；极端天气入口与具体天气
watch(eventId, (id) => {
  rollResult.value = null
  pendingRollOption.value = null
  postEventFeedbackLines.value = []
  pendingNextId.value = undefined
  cultivationLevelUpMsg.value = ''
  if (/_lose$/.test(id)) {
    hadCombatFailure.value = true
  }
  if (id in NPC_HUB_TO_NPC && npcHubAffectionSnapshot.value === null) {
    const npcId = NPC_HUB_TO_NPC[id]
    npcHubAffectionSnapshot.value = { [npcId]: getNpcAffection(npcId) }
  }
  if (id === 'event_extreme_roll') {
    const pick = EXTREME_WEATHER_IDS[Math.floor(Math.random() * EXTREME_WEATHER_IDS.length)]
    router.replace({ query: { ...route.query, eventId: pick } })
    return
  }
  if (EXTREME_WEATHER_IDS.includes(id as typeof EXTREME_WEATHER_IDS[number])) {
    const shelterLevel = getBuildingLevel('shelter')
    if (shelterLevel < 2) {
      const tag = EXTREME_EFFECT_TAGS[id]
      if (tag) addBuff(tag, 1)
    }
    const party = gameState.value.party ?? []
    if (party.length > 0) {
      const npcId = party[0]
      const aff = getNpcAffection(npcId) ?? 0
      const tier = aff >= 501 ? 'highest' : aff >= 301 ? 'high' : aff >= 101 ? 'mid' : 'low'
      const byNpc = extremeWeatherDialogue[id]?.[npcId]
      const lines = byNpc?.[tier]
      if (lines?.length) {
        pickedExtremeWeatherLine.value = lines[Math.floor(Math.random() * lines.length)]
      } else {
        const npc = npcsList.find(n => n.id === npcId)
        pickedExtremeWeatherLine.value = npc ? `极端天气下，${npc.name}与你一同应对。` : ''
      }
    } else {
      pickedExtremeWeatherLine.value = ''
    }
    return
  }
  pickedExtremeWeatherLine.value = ''
  if (id === 'event_daily_entry') {
    const state = getRawState()
    const day = state.day

    if (getDailyEventsRemaining() <= 0) {
      router.push('/daily')
      return
    }
    setGameState({ ...state, shopSelectionsUsed: 0 })
    hadCombatFailure.value = false
    if (day >= 0 && Math.random() < 0.1) {
      const known = state.knownNpcs ?? []
      const party = state.party ?? []
      const aff = state.npcAffection ?? {}
      const ENCOUNTER_NPC_IDS = ['npc_hexian', 'npc_doctor', 'npc_soldier', 'npc_baique', 'npc_jiangtang', 'npc_muqingrou', 'npc_kangyanbie', 'npc_yuejiahe', 'npc_fangziyou', 'npc_duanfangxun', 'npc_duanyan'] as const
      const NPC_ENCounter_EVENT_IDS: Record<string, string> = {
        npc_hexian: 'event_npc_encounter_hexian',
        npc_doctor: 'event_npc_encounter_doctor',
        npc_soldier: 'event_npc_encounter_soldier',
        npc_baique: 'event_npc_encounter_baique',
        npc_jiangtang: 'event_npc_encounter_jiangtang',
        npc_muqingrou: 'event_npc_encounter_muqingrou',
        npc_kangyanbie: 'event_npc_encounter_kangyanbie',
        npc_yuejiahe: 'event_npc_encounter_yuejiahe',
        npc_fangziyou: 'event_npc_encounter_fangziyou',
        npc_duanfangxun: 'event_npc_encounter_duanfangxun',
        npc_duanyan: 'event_npc_encounter_duanyan'
      }
      const encounterEligible = ENCOUNTER_NPC_IDS.filter(
        npcId => known.includes(npcId) && !party.includes(npcId) && (aff[npcId] ?? 0) >= 21
      )
      if (encounterEligible.length > 0) {
        const pick = encounterEligible[Math.floor(Math.random() * encounterEligible.length)]
        const BROTHER_ENCOUNTER: Record<string, { brother: string; event: string }> = {
          npc_duanfangxun: { brother: 'npc_duanyan', event: 'event_encounter_dfx_party_dy' },
          npc_duanyan: { brother: 'npc_duanfangxun', event: 'event_encounter_dy_party_dfx' }
        }
        const bro = BROTHER_ENCOUNTER[pick]
        const encounterId = (bro && party.includes(bro.brother))
          ? bro.event
          : NPC_ENCounter_EVENT_IDS[pick]
        if (encounterId) {
          router.replace({ query: { ...route.query, eventId: encounterId } })
          return
        }
      }
    }
    router.replace({ query: { ...route.query, eventId: 'event_day_minus3_choice' } })
    return
  }
  if (id === 'event_open_chest') {
    const randomId = OPEN_CHEST_POOL[Math.floor(Math.random() * OPEN_CHEST_POOL.length)]
    router.replace({ query: { ...route.query, eventId: randomId } })
    return
  }
  const m = id.match(FACTION_DAILY_EVENT_RE)
  if (m && FACTION_SPECIAL_FACTIONS.includes(m[1] as typeof FACTION_SPECIAL_FACTIONS[number])) {
    const ids = getFactionSpecialEventIds(m[1])
    const randomId = ids[Math.floor(Math.random() * ids.length)]
    router.replace({ query: { ...route.query, eventId: randomId } })
  }
}, { immediate: true })

const SOCIAL_POOL_PRE = [
  'pre_social_cafe',
  'pre_social_street_food',
  'pre_social_park',
  'pre_social_convenience',
  'pre_social_bookstore',
  'pre_social_bus_stop',
  'pre_social_linwan_sight'
]
const SOCIAL_POOL_POST = ['event_meet_doctor', 'event_meet_soldier', 'event_hexian_first_encounter', 'event_baique_first_encounter', 'event_jiangtang_first_encounter', 'event_muqingrou_first_encounter', 'event_kangyanbie_first_encounter', 'event_yuejiahe_first_encounter', 'event_fangziyou_first_encounter', 'event_duanfangxun_first_encounter', 'event_duanyan_first_encounter']

const HEXIAN_NPC_ID = 'npc_hexian'
const DUANYAN_NPC_ID = 'npc_duanyan'
const DUANYAN_RANDOM_POOL: string[][] = [
  ['event_duanyan_r_lv1_1', 'event_duanyan_r_lv1_2', 'event_duanyan_r_lv1_3', 'event_duanyan_r_lv1_4', 'event_duanyan_r_lv1_5', 'event_duanyan_r_lv1_6', 'event_duanyan_r_lv1_7', 'event_duanyan_r_lv1_8', 'event_duanyan_r_lv1_9', 'event_duanyan_r_lv1_10'],
  ['event_duanyan_r_lv2_1', 'event_duanyan_r_lv2_2', 'event_duanyan_r_lv2_3', 'event_duanyan_r_lv2_4', 'event_duanyan_r_lv2_5', 'event_duanyan_r_lv2_6', 'event_duanyan_r_lv2_7', 'event_duanyan_r_lv2_8', 'event_duanyan_r_lv2_9', 'event_duanyan_r_lv2_10'],
  ['event_duanyan_r_lv3_1', 'event_duanyan_r_lv3_2', 'event_duanyan_r_lv3_3', 'event_duanyan_r_lv3_4', 'event_duanyan_r_lv3_5', 'event_duanyan_r_lv3_6', 'event_duanyan_r_lv3_7', 'event_duanyan_r_lv3_8', 'event_duanyan_r_lv3_9', 'event_duanyan_r_lv3_10'],
  ['event_duanyan_r_lv4_1', 'event_duanyan_r_lv4_2', 'event_duanyan_r_lv4_3', 'event_duanyan_r_lv4_4', 'event_duanyan_r_lv4_5', 'event_duanyan_r_lv4_6', 'event_duanyan_r_lv4_7', 'event_duanyan_r_lv4_8', 'event_duanyan_r_lv4_9', 'event_duanyan_r_lv4_10'],
  ['event_duanyan_r_lv5_1', 'event_duanyan_r_lv5_2', 'event_duanyan_r_lv5_3', 'event_duanyan_r_lv5_4', 'event_duanyan_r_lv5_5', 'event_duanyan_r_lv5_6', 'event_duanyan_r_lv5_7', 'event_duanyan_r_lv5_8', 'event_duanyan_r_lv5_9', 'event_duanyan_r_lv5_10'],
  ['event_duanyan_r_lv6_1', 'event_duanyan_r_lv6_2', 'event_duanyan_r_lv6_3', 'event_duanyan_r_lv6_4', 'event_duanyan_r_lv6_5', 'event_duanyan_r_lv6_6', 'event_duanyan_r_lv6_7', 'event_duanyan_r_lv6_8', 'event_duanyan_r_lv6_9', 'event_duanyan_r_lv6_10']
]
const DUANFANGXUN_NPC_ID = 'npc_duanfangxun'
const DUANFANGXUN_RANDOM_POOL: string[][] = [
  ['event_duanfangxun_r_lv1_1', 'event_duanfangxun_r_lv1_2', 'event_duanfangxun_r_lv1_3', 'event_duanfangxun_r_lv1_4', 'event_duanfangxun_r_lv1_5', 'event_duanfangxun_r_lv1_6', 'event_duanfangxun_r_lv1_7', 'event_duanfangxun_r_lv1_8', 'event_duanfangxun_r_lv1_9', 'event_duanfangxun_r_lv1_10'],
  ['event_duanfangxun_r_lv2_1', 'event_duanfangxun_r_lv2_2', 'event_duanfangxun_r_lv2_3', 'event_duanfangxun_r_lv2_4', 'event_duanfangxun_r_lv2_5', 'event_duanfangxun_r_lv2_6', 'event_duanfangxun_r_lv2_7', 'event_duanfangxun_r_lv2_8', 'event_duanfangxun_r_lv2_9', 'event_duanfangxun_r_lv2_10'],
  ['event_duanfangxun_r_lv3_1', 'event_duanfangxun_r_lv3_2', 'event_duanfangxun_r_lv3_3', 'event_duanfangxun_r_lv3_4', 'event_duanfangxun_r_lv3_5', 'event_duanfangxun_r_lv3_6', 'event_duanfangxun_r_lv3_7', 'event_duanfangxun_r_lv3_8', 'event_duanfangxun_r_lv3_9', 'event_duanfangxun_r_lv3_10'],
  ['event_duanfangxun_r_lv4_1', 'event_duanfangxun_r_lv4_2', 'event_duanfangxun_r_lv4_3', 'event_duanfangxun_r_lv4_4', 'event_duanfangxun_r_lv4_5', 'event_duanfangxun_r_lv4_6', 'event_duanfangxun_r_lv4_7', 'event_duanfangxun_r_lv4_8', 'event_duanfangxun_r_lv4_9', 'event_duanfangxun_r_lv4_10'],
  ['event_duanfangxun_r_lv5_1', 'event_duanfangxun_r_lv5_2', 'event_duanfangxun_r_lv5_3', 'event_duanfangxun_r_lv5_4', 'event_duanfangxun_r_lv5_5', 'event_duanfangxun_r_lv5_6', 'event_duanfangxun_r_lv5_7', 'event_duanfangxun_r_lv5_8', 'event_duanfangxun_r_lv5_9', 'event_duanfangxun_r_lv5_10'],
  ['event_duanfangxun_r_lv6_1', 'event_duanfangxun_r_lv6_2', 'event_duanfangxun_r_lv6_3', 'event_duanfangxun_r_lv6_4', 'event_duanfangxun_r_lv6_5', 'event_duanfangxun_r_lv6_6', 'event_duanfangxun_r_lv6_7', 'event_duanfangxun_r_lv6_8', 'event_duanfangxun_r_lv6_9', 'event_duanfangxun_r_lv6_10']
]
const FANGZIYOU_NPC_ID = 'npc_fangziyou'
const FANGZIYOU_RANDOM_POOL: string[][] = [
  ['event_fangziyou_r_lv1_1', 'event_fangziyou_r_lv1_2', 'event_fangziyou_r_lv1_3', 'event_fangziyou_r_lv1_4', 'event_fangziyou_r_lv1_5', 'event_fangziyou_r_lv1_6', 'event_fangziyou_r_lv1_7', 'event_fangziyou_r_lv1_8', 'event_fangziyou_r_lv1_9', 'event_fangziyou_r_lv1_10'],
  ['event_fangziyou_r_lv2_1', 'event_fangziyou_r_lv2_2', 'event_fangziyou_r_lv2_3', 'event_fangziyou_r_lv2_4', 'event_fangziyou_r_lv2_5', 'event_fangziyou_r_lv2_6', 'event_fangziyou_r_lv2_7', 'event_fangziyou_r_lv2_8', 'event_fangziyou_r_lv2_9', 'event_fangziyou_r_lv2_10'],
  ['event_fangziyou_r_lv3_1', 'event_fangziyou_r_lv3_2', 'event_fangziyou_r_lv3_3', 'event_fangziyou_r_lv3_4', 'event_fangziyou_r_lv3_5', 'event_fangziyou_r_lv3_6', 'event_fangziyou_r_lv3_7', 'event_fangziyou_r_lv3_8', 'event_fangziyou_r_lv3_9', 'event_fangziyou_r_lv3_10'],
  ['event_fangziyou_r_lv4_1', 'event_fangziyou_r_lv4_2', 'event_fangziyou_r_lv4_3', 'event_fangziyou_r_lv4_4', 'event_fangziyou_r_lv4_5', 'event_fangziyou_r_lv4_6', 'event_fangziyou_r_lv4_7', 'event_fangziyou_r_lv4_8', 'event_fangziyou_r_lv4_9', 'event_fangziyou_r_lv4_10'],
  ['event_fangziyou_r_lv5_1', 'event_fangziyou_r_lv5_2', 'event_fangziyou_r_lv5_3', 'event_fangziyou_r_lv5_4', 'event_fangziyou_r_lv5_5', 'event_fangziyou_r_lv5_6', 'event_fangziyou_r_lv5_7', 'event_fangziyou_r_lv5_8', 'event_fangziyou_r_lv5_9', 'event_fangziyou_r_lv5_10'],
  ['event_fangziyou_r_lv6_1', 'event_fangziyou_r_lv6_2', 'event_fangziyou_r_lv6_3', 'event_fangziyou_r_lv6_4', 'event_fangziyou_r_lv6_5', 'event_fangziyou_r_lv6_6', 'event_fangziyou_r_lv6_7', 'event_fangziyou_r_lv6_8', 'event_fangziyou_r_lv6_9', 'event_fangziyou_r_lv6_10']
]
const BAIQUE_NPC_ID = 'npc_baique'
const JIANGTANG_NPC_ID = 'npc_jiangtang'
const MUQINGROU_NPC_ID = 'npc_muqingrou'
const KANGYANBIE_NPC_ID = 'npc_kangyanbie'
const YUEJIAHE_NPC_ID = 'npc_yuejiahe'
const YUEJIAHE_RANDOM_POOL: string[][] = [
  ['event_yuejiahe_r_lv1_1', 'event_yuejiahe_r_lv1_2', 'event_yuejiahe_r_lv1_3', 'event_yuejiahe_r_lv1_4', 'event_yuejiahe_r_lv1_5', 'event_yuejiahe_r_lv1_6', 'event_yuejiahe_r_lv1_7', 'event_yuejiahe_r_lv1_8', 'event_yuejiahe_r_lv1_9', 'event_yuejiahe_r_lv1_10'],
  ['event_yuejiahe_r_lv2_1', 'event_yuejiahe_r_lv2_2', 'event_yuejiahe_r_lv2_3', 'event_yuejiahe_r_lv2_4', 'event_yuejiahe_r_lv2_5', 'event_yuejiahe_r_lv2_6', 'event_yuejiahe_r_lv2_7', 'event_yuejiahe_r_lv2_8', 'event_yuejiahe_r_lv2_9', 'event_yuejiahe_r_lv2_10'],
  ['event_yuejiahe_r_lv3_1', 'event_yuejiahe_r_lv3_2', 'event_yuejiahe_r_lv3_3', 'event_yuejiahe_r_lv3_4', 'event_yuejiahe_r_lv3_5', 'event_yuejiahe_r_lv3_6', 'event_yuejiahe_r_lv3_7', 'event_yuejiahe_r_lv3_8', 'event_yuejiahe_r_lv3_9', 'event_yuejiahe_r_lv3_10'],
  ['event_yuejiahe_r_lv4_1', 'event_yuejiahe_r_lv4_2', 'event_yuejiahe_r_lv4_3', 'event_yuejiahe_r_lv4_4', 'event_yuejiahe_r_lv4_5', 'event_yuejiahe_r_lv4_6', 'event_yuejiahe_r_lv4_7', 'event_yuejiahe_r_lv4_8', 'event_yuejiahe_r_lv4_9', 'event_yuejiahe_r_lv4_10'],
  ['event_yuejiahe_r_lv5_1', 'event_yuejiahe_r_lv5_2', 'event_yuejiahe_r_lv5_3', 'event_yuejiahe_r_lv5_4', 'event_yuejiahe_r_lv5_5', 'event_yuejiahe_r_lv5_6', 'event_yuejiahe_r_lv5_7', 'event_yuejiahe_r_lv5_8', 'event_yuejiahe_r_lv5_9', 'event_yuejiahe_r_lv5_10'],
  ['event_yuejiahe_r_lv6_1', 'event_yuejiahe_r_lv6_2', 'event_yuejiahe_r_lv6_3', 'event_yuejiahe_r_lv6_4', 'event_yuejiahe_r_lv6_5', 'event_yuejiahe_r_lv6_6', 'event_yuejiahe_r_lv6_7', 'event_yuejiahe_r_lv6_8', 'event_yuejiahe_r_lv6_9', 'event_yuejiahe_r_lv6_10']
]
const KANGYANBIE_RANDOM_POOL: string[][] = [
  ['event_kangyanbie_r_lv1_1', 'event_kangyanbie_r_lv1_2', 'event_kangyanbie_r_lv1_3', 'event_kangyanbie_r_lv1_4', 'event_kangyanbie_r_lv1_5', 'event_kangyanbie_r_lv1_6', 'event_kangyanbie_r_lv1_7', 'event_kangyanbie_r_lv1_8', 'event_kangyanbie_r_lv1_9', 'event_kangyanbie_r_lv1_10'],
  ['event_kangyanbie_r_lv2_1', 'event_kangyanbie_r_lv2_2', 'event_kangyanbie_r_lv2_3', 'event_kangyanbie_r_lv2_4', 'event_kangyanbie_r_lv2_5', 'event_kangyanbie_r_lv2_6', 'event_kangyanbie_r_lv2_7', 'event_kangyanbie_r_lv2_8', 'event_kangyanbie_r_lv2_9', 'event_kangyanbie_r_lv2_10'],
  ['event_kangyanbie_r_lv3_1', 'event_kangyanbie_r_lv3_2', 'event_kangyanbie_r_lv3_3', 'event_kangyanbie_r_lv3_4', 'event_kangyanbie_r_lv3_5', 'event_kangyanbie_r_lv3_6', 'event_kangyanbie_r_lv3_7', 'event_kangyanbie_r_lv3_8', 'event_kangyanbie_r_lv3_9', 'event_kangyanbie_r_lv3_10'],
  ['event_kangyanbie_r_lv4_1', 'event_kangyanbie_r_lv4_2', 'event_kangyanbie_r_lv4_3', 'event_kangyanbie_r_lv4_4', 'event_kangyanbie_r_lv4_5', 'event_kangyanbie_r_lv4_6', 'event_kangyanbie_r_lv4_7', 'event_kangyanbie_r_lv4_8', 'event_kangyanbie_r_lv4_9', 'event_kangyanbie_r_lv4_10'],
  ['event_kangyanbie_r_lv5_1', 'event_kangyanbie_r_lv5_2', 'event_kangyanbie_r_lv5_3', 'event_kangyanbie_r_lv5_4', 'event_kangyanbie_r_lv5_5', 'event_kangyanbie_r_lv5_6', 'event_kangyanbie_r_lv5_7', 'event_kangyanbie_r_lv5_8', 'event_kangyanbie_r_lv5_9', 'event_kangyanbie_r_lv5_10'],
  ['event_kangyanbie_r_lv6_1', 'event_kangyanbie_r_lv6_2', 'event_kangyanbie_r_lv6_3', 'event_kangyanbie_r_lv6_4', 'event_kangyanbie_r_lv6_5', 'event_kangyanbie_r_lv6_6', 'event_kangyanbie_r_lv6_7', 'event_kangyanbie_r_lv6_8', 'event_kangyanbie_r_lv6_9', 'event_kangyanbie_r_lv6_10']
]
const MUQINGROU_RANDOM_POOL: string[][] = [
  ['event_muqingrou_r_lv1_1', 'event_muqingrou_r_lv1_2', 'event_muqingrou_r_lv1_3', 'event_muqingrou_r_lv1_4', 'event_muqingrou_r_lv1_5', 'event_muqingrou_r_lv1_6', 'event_muqingrou_r_lv1_7', 'event_muqingrou_r_lv1_8', 'event_muqingrou_r_lv1_9', 'event_muqingrou_r_lv1_10'],
  ['event_muqingrou_r_lv2_1', 'event_muqingrou_r_lv2_2', 'event_muqingrou_r_lv2_3', 'event_muqingrou_r_lv2_4', 'event_muqingrou_r_lv2_5', 'event_muqingrou_r_lv2_6', 'event_muqingrou_r_lv2_7', 'event_muqingrou_r_lv2_8', 'event_muqingrou_r_lv2_9', 'event_muqingrou_r_lv2_10'],
  ['event_muqingrou_r_lv3_1', 'event_muqingrou_r_lv3_2', 'event_muqingrou_r_lv3_3', 'event_muqingrou_r_lv3_4', 'event_muqingrou_r_lv3_5', 'event_muqingrou_r_lv3_6', 'event_muqingrou_r_lv3_7', 'event_muqingrou_r_lv3_8', 'event_muqingrou_r_lv3_9', 'event_muqingrou_r_lv3_10'],
  ['event_muqingrou_r_lv4_1', 'event_muqingrou_r_lv4_2', 'event_muqingrou_r_lv4_3', 'event_muqingrou_r_lv4_4', 'event_muqingrou_r_lv4_5', 'event_muqingrou_r_lv4_6', 'event_muqingrou_r_lv4_7', 'event_muqingrou_r_lv4_8', 'event_muqingrou_r_lv4_9', 'event_muqingrou_r_lv4_10'],
  ['event_muqingrou_r_lv5_1', 'event_muqingrou_r_lv5_2', 'event_muqingrou_r_lv5_3', 'event_muqingrou_r_lv5_4', 'event_muqingrou_r_lv5_5', 'event_muqingrou_r_lv5_6', 'event_muqingrou_r_lv5_7', 'event_muqingrou_r_lv5_8', 'event_muqingrou_r_lv5_9', 'event_muqingrou_r_lv5_10'],
  ['event_muqingrou_r_lv6_1', 'event_muqingrou_r_lv6_2', 'event_muqingrou_r_lv6_3', 'event_muqingrou_r_lv6_4', 'event_muqingrou_r_lv6_5', 'event_muqingrou_r_lv6_6', 'event_muqingrou_r_lv6_7', 'event_muqingrou_r_lv6_8', 'event_muqingrou_r_lv6_9', 'event_muqingrou_r_lv6_10']
]
const JIANGTANG_RANDOM_POOL: string[][] = [
  ['event_jiangtang_r_lv1_1', 'event_jiangtang_r_lv1_2', 'event_jiangtang_r_lv1_3', 'event_jiangtang_r_lv1_4', 'event_jiangtang_r_lv1_5', 'event_jiangtang_r_lv1_6', 'event_jiangtang_r_lv1_7', 'event_jiangtang_r_lv1_8', 'event_jiangtang_r_lv1_9', 'event_jiangtang_r_lv1_10'],
  ['event_jiangtang_r_lv2_1', 'event_jiangtang_r_lv2_2', 'event_jiangtang_r_lv2_3', 'event_jiangtang_r_lv2_4', 'event_jiangtang_r_lv2_5', 'event_jiangtang_r_lv2_6', 'event_jiangtang_r_lv2_7', 'event_jiangtang_r_lv2_8', 'event_jiangtang_r_lv2_9', 'event_jiangtang_r_lv2_10'],
  ['event_jiangtang_r_lv3_1', 'event_jiangtang_r_lv3_2', 'event_jiangtang_r_lv3_3', 'event_jiangtang_r_lv3_4', 'event_jiangtang_r_lv3_5', 'event_jiangtang_r_lv3_6', 'event_jiangtang_r_lv3_7', 'event_jiangtang_r_lv3_8', 'event_jiangtang_r_lv3_9', 'event_jiangtang_r_lv3_10'],
  ['event_jiangtang_r_lv4_1', 'event_jiangtang_r_lv4_2', 'event_jiangtang_r_lv4_3', 'event_jiangtang_r_lv4_4', 'event_jiangtang_r_lv4_5', 'event_jiangtang_r_lv4_6', 'event_jiangtang_r_lv4_7', 'event_jiangtang_r_lv4_8', 'event_jiangtang_r_lv4_9', 'event_jiangtang_r_lv4_10'],
  ['event_jiangtang_r_lv5_1', 'event_jiangtang_r_lv5_2', 'event_jiangtang_r_lv5_3', 'event_jiangtang_r_lv5_4', 'event_jiangtang_r_lv5_5', 'event_jiangtang_r_lv5_6', 'event_jiangtang_r_lv5_7', 'event_jiangtang_r_lv5_8', 'event_jiangtang_r_lv5_9', 'event_jiangtang_r_lv5_10'],
  ['event_jiangtang_r_lv6_1', 'event_jiangtang_r_lv6_2', 'event_jiangtang_r_lv6_3', 'event_jiangtang_r_lv6_4', 'event_jiangtang_r_lv6_5', 'event_jiangtang_r_lv6_6', 'event_jiangtang_r_lv6_7', 'event_jiangtang_r_lv6_8', 'event_jiangtang_r_lv6_9', 'event_jiangtang_r_lv6_10']
]
const BAIQUE_RANDOM_POOL: string[][] = [
  ['event_baique_r_lv1_1', 'event_baique_r_lv1_2', 'event_baique_r_lv1_3', 'event_baique_r_lv1_4', 'event_baique_r_lv1_5', 'event_baique_r_lv1_6', 'event_baique_r_lv1_7', 'event_baique_r_lv1_8', 'event_baique_r_lv1_9', 'event_baique_r_lv1_10'],
  ['event_baique_r_lv2_1', 'event_baique_r_lv2_2', 'event_baique_r_lv2_3', 'event_baique_r_lv2_4', 'event_baique_r_lv2_5', 'event_baique_r_lv2_6', 'event_baique_r_lv2_7', 'event_baique_r_lv2_8', 'event_baique_r_lv2_9', 'event_baique_r_lv2_10'],
  ['event_baique_r_lv3_1', 'event_baique_r_lv3_2', 'event_baique_r_lv3_3', 'event_baique_r_lv3_4', 'event_baique_r_lv3_5', 'event_baique_r_lv3_6', 'event_baique_r_lv3_7', 'event_baique_r_lv3_8', 'event_baique_r_lv3_9', 'event_baique_r_lv3_10'],
  ['event_baique_r_lv4_1', 'event_baique_r_lv4_2', 'event_baique_r_lv4_3', 'event_baique_r_lv4_4', 'event_baique_r_lv4_5', 'event_baique_r_lv4_6', 'event_baique_r_lv4_7', 'event_baique_r_lv4_8', 'event_baique_r_lv4_9', 'event_baique_r_lv4_10'],
  ['event_baique_r_lv5_1', 'event_baique_r_lv5_2', 'event_baique_r_lv5_3', 'event_baique_r_lv5_4', 'event_baique_r_lv5_5', 'event_baique_r_lv5_6', 'event_baique_r_lv5_7', 'event_baique_r_lv5_8', 'event_baique_r_lv5_9', 'event_baique_r_lv5_10'],
  ['event_baique_r_lv6_1', 'event_baique_r_lv6_2', 'event_baique_r_lv6_3', 'event_baique_r_lv6_4', 'event_baique_r_lv6_5', 'event_baique_r_lv6_6', 'event_baique_r_lv6_7', 'event_baique_r_lv6_8', 'event_baique_r_lv6_9', 'event_baique_r_lv6_10']
]
const HEXIAN_RANDOM_POOL: string[][] = [
  ['event_hexian_r_lv1_1', 'event_hexian_r_lv1_2', 'event_hexian_r_lv1_3', 'event_hexian_r_lv1_4', 'event_hexian_r_lv1_5', 'event_hexian_r_lv1_6', 'event_hexian_r_lv1_7', 'event_hexian_r_lv1_8', 'event_hexian_r_lv1_9', 'event_hexian_r_lv1_10'],
  ['event_hexian_r_lv2_1', 'event_hexian_r_lv2_2', 'event_hexian_r_lv2_3', 'event_hexian_r_lv2_4', 'event_hexian_r_lv2_5', 'event_hexian_r_lv2_6', 'event_hexian_r_lv2_7', 'event_hexian_r_lv2_8', 'event_hexian_r_lv2_9', 'event_hexian_r_lv2_10'],
  ['event_hexian_r_lv3_1', 'event_hexian_r_lv3_2', 'event_hexian_r_lv3_3', 'event_hexian_r_lv3_4', 'event_hexian_r_lv3_5', 'event_hexian_r_lv3_6', 'event_hexian_r_lv3_7', 'event_hexian_r_lv3_8', 'event_hexian_r_lv3_9', 'event_hexian_r_lv3_10'],
  ['event_hexian_r_lv4_1', 'event_hexian_r_lv4_2', 'event_hexian_r_lv4_3', 'event_hexian_r_lv4_4', 'event_hexian_r_lv4_5', 'event_hexian_r_lv4_6', 'event_hexian_r_lv4_7', 'event_hexian_r_lv4_8', 'event_hexian_r_lv4_9', 'event_hexian_r_lv4_10'],
  ['event_hexian_r_lv5_1', 'event_hexian_r_lv5_2', 'event_hexian_r_lv5_3', 'event_hexian_r_lv5_4', 'event_hexian_r_lv5_5', 'event_hexian_r_lv5_6', 'event_hexian_r_lv5_7', 'event_hexian_r_lv5_8', 'event_hexian_r_lv5_9', 'event_hexian_r_lv5_10'],
  ['event_hexian_r_lv6_1', 'event_hexian_r_lv6_2', 'event_hexian_r_lv6_3', 'event_hexian_r_lv6_4', 'event_hexian_r_lv6_5', 'event_hexian_r_lv6_6', 'event_hexian_r_lv6_7', 'event_hexian_r_lv6_8', 'event_hexian_r_lv6_9', 'event_hexian_r_lv6_10']
]

const PRE_APOCALYPSE_POOL = [
  'pre_01_supermarket', 'pre_02_wholesale', 'pre_03_convenience', 'pre_04_pharmacy', 'pre_05_hardware',
  'pre_06_market', 'pre_07_water_station', 'pre_08_warehouse', 'pre_09_neighbor', 'pre_10_group_buy',
  'pre_11_office', 'pre_12_canteen', 'pre_13_gas_station', 'pre_14_site', 'pre_15_hospital',
  'pre_16_temple', 'pre_17_express', 'pre_18_cold_storage', 'pre_19_farm_market', 'pre_20_night_restock'
]

const TOILET_ROLL_ID = 'event_toilet_roll'

function tryAdvanceDay() {
  if (eventId.value !== 'event_advance_day') return
  if (fromExtremeWeather.value) {
    fromExtremeWeather.value = false
    // 从极端天气「继续」进入，直接推进日期
  } else if (gameState.value.day >= 0 && Math.random() < EXTREME_WEATHER_CHANCE) {
    router.replace({ query: { ...route.query, eventId: 'event_extreme_roll' } })
    return
  }
  const currentDay = gameState.value.day
  // 当天结束前先发放「当日达」等当前日的配送，再推进日期；周期最长 MAX_DAY 天
  const deliveryResultForCurrentDay = applyDeliveriesForDay(currentDay)
  setDay(Math.min(currentDay + 1, MAX_DAY))
  resetDailyTracking()
  const newDay = Math.min(currentDay + 1, MAX_DAY)
  if (newDay >= 7) addFlag('mainline_ch2_available')
  if (newDay >= 30) addFlag('mainline_ch3_available')
  if (newDay >= 90) addFlag('mainline_ch4_available')
  generateMailForDay(currentDay + 1)
  applyDailyOutput()
  const deliveryResult = applyDeliveriesForToday()
  if (!applyDailyConsumption()) {
    router.replace({ query: { ...route.query, eventId: 'event_ending_starve' } })
    return
  }
  const state = getRawState()
  if (state.day >= 0) {
    const attrs = state.attributes
    setAttributes({
      energy: Math.max(0, attrs.energy - 5),
      mood: Math.max(0, attrs.mood - 2)
    })
  }
  // 拼夕夕在末世日或之后到货：弹窗提示无法送达，钱打了水漂
  if (deliveryResult.pddLost) {
    router.replace({ query: { ...route.query, eventId: 'event_day0_pdd_fail' } })
    return
  }
  // 拼夕夕在末世前到货：弹窗展示到货结果与幸运检定
  if (deliveryResult.pddDelivered && deliveryResult.pddBadRate != null) {
    setLastPddDeliveryBadRate(deliveryResult.pddBadRate)
    router.replace({ query: { ...route.query, eventId: 'event_pdd_arrival' } })
    return
  }
  // 狗东当日达已发放：弹窗提示物品已放入背包，再继续结局/主线/每日
  if (deliveryResultForCurrentDay.jdDelivered) {
    router.replace({ query: { ...route.query, eventId: 'event_jd_arrival' } })
    return
  }
  redirectAfterDayAdvance(newDay)
}

/** 进入新一天后的统一跳转：结局判定 → 主线章节 → 每日 */
function redirectAfterDayAdvance(newDay: number) {
  const stateAfter = getRawState()
  const endingId = getEndingEventId(stateAfter)
  if (endingId) {
    router.replace({ query: { ...route.query, eventId: endingId } })
    return
  }
  const flags = getFlags()
  if (newDay === 0 && !flags.includes('mainline_1_done')) {
    router.replace({ query: { ...route.query, eventId: 'event_mainline_1' } })
    return
  }
  if (newDay === 7 && !flags.includes('mainline_2_done')) {
    router.replace({ query: { ...route.query, eventId: 'event_mainline_2' } })
    return
  }
  if (newDay === 30 && !flags.includes('mainline_3_done')) {
    router.replace({ query: { ...route.query, eventId: 'event_mainline_3' } })
    return
  }
  if (newDay === 90 && !flags.includes('mainline_4_done')) {
    router.replace({ query: { ...route.query, eventId: 'event_mainline_4' } })
    return
  }
  router.push('/daily')
}

function tryExploreRoll() {
  if (eventId.value !== 'event_explore_roll') return
  const day = gameState.value.day
  const factionId = gameState.value.profile?.factionId ?? ''
  const flags = gameState.value.flags ?? []
  let pool: string[] = day < 0 ? PRE_APOCALYPSE_POOL : [...EXPLORE_POOL]
  if (day >= 0) {
    const combatPool = getCombatPoolForDay(day)
    pool = [...pool, ...combatPool, ...POST_APOCALYPSE_RANDOM_POOL]
  }
  if (day >= 0 && factionId && FACTION_SPECIAL_FACTIONS.includes(factionId as typeof FACTION_SPECIAL_FACTIONS[number])) {
    pool = [...pool, FACTION_RANDOM_EXPLORE]
  }
  const remaining = getDailyEventsRemaining()
  const picks: string[] = []
  const usedInBatch: string[] = []
  for (let i = 0; i < remaining; i++) {
    const filtered = filterEventPool(pool, day, factionId, flags).filter(id => !usedInBatch.includes(id))
    const poolToUse = filtered.length > 0 ? filtered : pool
    let pick = pickWeightedFromPool(poolToUse)
    if (pick === FACTION_RANDOM_EXPLORE && factionId) {
      const ids = getFactionSpecialEventIds(factionId)
      pick = ids[Math.floor(Math.random() * ids.length)]
    }
    picks.push(pick)
    usedInBatch.push(pick)
  }
  exploreQueue.value = picks.slice(1)
  addRecentEventId(picks[0])
  router.replace({ query: { ...route.query, eventId: picks[0] } })
}

function trySocialRoll() {
  if (eventId.value !== 'event_social_roll') return
  const day = gameState.value.day
  const factionId = gameState.value.profile?.factionId ?? ''
  const flags = gameState.value.flags ?? []
  const pool = day < 0 ? SOCIAL_POOL_PRE : SOCIAL_POOL_POST
  const filtered = filterEventPool(pool, day, factionId, flags)
  const poolToUse = filtered.length > 0 ? filtered : pool
  let pick = pickWeightedFromPool(poolToUse)
  if (pick === 'event_hexian_first_encounter' && gameState.value.knownNpcs?.includes(HEXIAN_NPC_ID)) {
    pick = 'event_hexian_hub'
  }
  if (pick === 'event_baique_first_encounter' && gameState.value.knownNpcs?.includes(BAIQUE_NPC_ID)) {
    pick = 'event_baique_hub'
  }
  if (pick === 'event_jiangtang_first_encounter' && gameState.value.knownNpcs?.includes(JIANGTANG_NPC_ID)) {
    pick = 'event_jiangtang_hub'
  }
  if (pick === 'event_muqingrou_first_encounter' && gameState.value.knownNpcs?.includes(MUQINGROU_NPC_ID)) {
    pick = 'event_muqingrou_hub'
  }
  if (pick === 'event_kangyanbie_first_encounter' && gameState.value.knownNpcs?.includes(KANGYANBIE_NPC_ID)) {
    pick = 'event_kangyanbie_hub'
  }
  if (pick === 'event_yuejiahe_first_encounter' && gameState.value.knownNpcs?.includes(YUEJIAHE_NPC_ID)) {
    pick = 'event_yuejiahe_hub'
  }
  if (pick === 'event_fangziyou_first_encounter' && gameState.value.knownNpcs?.includes(FANGZIYOU_NPC_ID)) {
    pick = 'event_fangziyou_hub'
  }
  if (pick === 'event_duanfangxun_first_encounter' && gameState.value.knownNpcs?.includes(DUANFANGXUN_NPC_ID)) {
    pick = 'event_duanfangxun_hub'
  }
  router.replace({ query: { ...route.query, eventId: pick } })
}

function pickRandomWithDebounce(npcId: string, pool: string[]): string {
  const state = getRawState()
  const recent = state.lastNpcRandomEventIds?.[npcId] ?? []
  const filtered = pool.filter(id => !recent.includes(id))
  const source = filtered.length > 0 ? filtered : pool
  const pick = source[Math.floor(Math.random() * source.length)]
  setGameState({
    ...state,
    lastNpcRandomEventIds: {
      ...(state.lastNpcRandomEventIds ?? {}),
      [npcId]: [...recent, pick].slice(-5)
    }
  })
  return pick
}

function tryHexianRandom() {
  if (eventId.value !== 'event_hexian_random') return
  const aff = getNpcAffection(HEXIAN_NPC_ID)
  const levelIndex = aff >= 801 ? 5 : aff >= 501 ? 4 : aff >= 301 ? 3 : aff >= 201 ? 2 : aff >= 101 ? 1 : 0
  const pool = HEXIAN_RANDOM_POOL[levelIndex]
  const pick = pickRandomWithDebounce(HEXIAN_NPC_ID, pool)
  router.replace({ query: { ...route.query, eventId: pick } })
}

function tryBaiQueRandom() {
  if (eventId.value !== 'event_baique_random') return
  const aff = getNpcAffection(BAIQUE_NPC_ID)
  const levelIndex = aff >= 801 ? 5 : aff >= 501 ? 4 : aff >= 301 ? 3 : aff >= 201 ? 2 : aff >= 101 ? 1 : 0
  const pool = BAIQUE_RANDOM_POOL[levelIndex]
  const pick = pickRandomWithDebounce(BAIQUE_NPC_ID, pool)
  router.replace({ query: { ...route.query, eventId: pick } })
}

function tryJiangTangRandom() {
  if (eventId.value !== 'event_jiangtang_random') return
  const aff = getNpcAffection(JIANGTANG_NPC_ID)
  const levelIndex = aff >= 801 ? 5 : aff >= 501 ? 4 : aff >= 301 ? 3 : aff >= 201 ? 2 : aff >= 101 ? 1 : 0
  const pool = JIANGTANG_RANDOM_POOL[levelIndex]
  const pick = pickRandomWithDebounce(JIANGTANG_NPC_ID, pool)
  router.replace({ query: { ...route.query, eventId: pick } })
}

function tryMuQingRouRandom() {
  if (eventId.value !== 'event_muqingrou_random') return
  const aff = getNpcAffection(MUQINGROU_NPC_ID)
  const levelIndex = aff >= 801 ? 5 : aff >= 501 ? 4 : aff >= 301 ? 3 : aff >= 201 ? 2 : aff >= 101 ? 1 : 0
  const pool = MUQINGROU_RANDOM_POOL[levelIndex]
  const pick = pickRandomWithDebounce(MUQINGROU_NPC_ID, pool)
  router.replace({ query: { ...route.query, eventId: pick } })
}

function tryKangYanBieRandom() {
  if (eventId.value !== 'event_kangyanbie_random') return
  const aff = getNpcAffection(KANGYANBIE_NPC_ID)
  const levelIndex = aff >= 801 ? 5 : aff >= 501 ? 4 : aff >= 301 ? 3 : aff >= 201 ? 2 : aff >= 101 ? 1 : 0
  const pool = KANGYANBIE_RANDOM_POOL[levelIndex]
  const pick = pickRandomWithDebounce(KANGYANBIE_NPC_ID, pool)
  router.replace({ query: { ...route.query, eventId: pick } })
}

function tryYueJiaHeRandom() {
  if (eventId.value !== 'event_yuejiahe_random') return
  const aff = getNpcAffection(YUEJIAHE_NPC_ID)
  const levelIndex = aff >= 801 ? 5 : aff >= 501 ? 4 : aff >= 301 ? 3 : aff >= 201 ? 2 : aff >= 101 ? 1 : 0
  const pool = YUEJIAHE_RANDOM_POOL[levelIndex]
  const pick = pickRandomWithDebounce(YUEJIAHE_NPC_ID, pool)
  router.replace({ query: { ...route.query, eventId: pick } })
}

function tryFangZiYouRandom() {
  if (eventId.value !== 'event_fangziyou_random') return
  const aff = getNpcAffection(FANGZIYOU_NPC_ID)
  const levelIndex = aff >= 801 ? 5 : aff >= 501 ? 4 : aff >= 301 ? 3 : aff >= 201 ? 2 : aff >= 101 ? 1 : 0
  const pool = FANGZIYOU_RANDOM_POOL[levelIndex]
  const pick = pickRandomWithDebounce(FANGZIYOU_NPC_ID, pool)
  router.replace({ query: { ...route.query, eventId: pick } })
}

function tryDuanFangXunRandom() {
  if (eventId.value !== 'event_duanfangxun_random') return
  const aff = getNpcAffection(DUANFANGXUN_NPC_ID)
  const levelIndex = aff >= 801 ? 5 : aff >= 501 ? 4 : aff >= 301 ? 3 : aff >= 201 ? 2 : aff >= 101 ? 1 : 0
  const pool = DUANFANGXUN_RANDOM_POOL[levelIndex]
  const pick = pickRandomWithDebounce(DUANFANGXUN_NPC_ID, pool)
  router.replace({ query: { ...route.query, eventId: pick } })
}

function tryDuanYanRandom() {
  if (eventId.value !== 'event_duanyan_random') return
  const aff = getNpcAffection(DUANYAN_NPC_ID)
  const levelIndex = aff >= 801 ? 5 : aff >= 501 ? 4 : aff >= 301 ? 3 : aff >= 201 ? 2 : aff >= 101 ? 1 : 0
  const pool = DUANYAN_RANDOM_POOL[levelIndex]
  const pick = pickRandomWithDebounce(DUANYAN_NPC_ID, pool)
  router.replace({ query: { ...route.query, eventId: pick } })
}

function tryToiletRoll() {
  if (eventId.value !== TOILET_ROLL_ID) return
  const hit = Math.random() < 0.1
  const nextId = hit ? 'event_toilet_meet_merchant' : 'event_toilet_normal'
  router.replace({ query: { ...route.query, eventId: nextId } })
}

function tryEndingDone() {
  if (eventId.value !== 'event_ending_done') return
  router.push('/')
}

function trySetEndingFlag() {
  const id = eventId.value
  if (id.startsWith('event_ending_') && id !== 'event_ending_done') {
    addFlag('ending_' + id.replace('event_ending_', ''))
    checkAchievements()
  }
}

watch(eventId, () => {
  rollResult.value = null
  pendingRollOption.value = null
  tryAdvanceDay()
  tryExploreRoll()
  trySocialRoll()
  tryHexianRandom()
  tryBaiQueRandom()
  tryJiangTangRandom()
  tryMuQingRouRandom()
  tryKangYanBieRandom()
  tryYueJiaHeRandom()
  tryFangZiYouRandom()
  tryDuanFangXunRandom()
  tryDuanYanRandom()
  tryToiletRoll()
  trySetEndingFlag()
  tryEndingDone()
})
onMounted(() => {
  tryAdvanceDay()
  tryExploreRoll()
  trySocialRoll()
  tryHexianRandom()
  tryBaiQueRandom()
  tryJiangTangRandom()
  tryMuQingRouRandom()
  tryKangYanBieRandom()
  tryYueJiaHeRandom()
  tryFangZiYouRandom()
  tryDuanFangXunRandom()
  tryDuanYanRandom()
  tryToiletRoll()
  trySetEndingFlag()
  tryEndingDone()
})
</script>

<style scoped>
.event-screen {
  min-height: 100vh;
  position: relative;
  background-size: cover;
  background-position: center;
}
.event-screen .screen-bg-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  pointer-events: none;
  z-index: 0;
}
.event-screen-content {
  position: relative;
  z-index: 1;
  padding: 1rem;
  max-width: 560px;
  margin: 0 auto;
}
.event-card {
  padding: 0;
}
.event-card-ornament {
  color: var(--jx3-gold);
  margin-bottom: 0.5rem;
}
.event-title {
  font-family: 'ZCOOL XiaoWei', serif;
  margin: 0 0 0.75rem;
  color: var(--jx3-gold);
  font-size: 1.2rem;
}
.event-illustration {
  width: 100%;
  height: 240px;
  margin-bottom: 0.75rem;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid var(--jx3-border);
  background: var(--jx3-bg-mid);
}
.event-illustration-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.event-text-wrap {
  display: flex;
  align-items: stretch;
  gap: 0.5rem;
  margin-bottom: 1rem;
}
.event-text-bar {
  flex: 0 0 8px;
  color: var(--jx3-border);
  display: flex;
  justify-content: center;
}
.event-text-bar svg {
  width: 8px;
  min-height: 60px;
  height: 100%;
}
.event-text {
  flex: 1;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
  margin: 0;
}
.event-text.daily-state {
  margin-top: 0.5rem;
  font-size: 0.95em;
  opacity: 0.9;
  white-space: pre-wrap;
  padding-left: 0.5rem;
  border-left: 2px solid var(--jx3-red);
  color: var(--jx3-text);
  margin: 0;
}

@media (max-width: 480px) {
  .event-text-wrap {
    gap: 0.25rem;
    padding-left: 0.25rem;
    padding-right: 0.25rem;
  }
  .event-text-bar {
    display: none;
  }
  .event-text {
    line-height: 1.8;
    font-size: 1.05rem;
    max-width: 32em;
  }
  .event-text--trade-intro {
    line-height: 1.8;
    font-size: 1.05rem;
  }
}

.roll-result {
  margin-bottom: 1rem;
  padding: 0.75rem;
  background: var(--jx3-bg-mid);
  border-radius: 8px;
  border: 1px solid var(--jx3-border-inner);
}
.dice { font-family: monospace; color: var(--jx3-text); }
.roll-result .dc { margin-top: 0.25rem; font-size: 0.9rem; color: var(--jx3-text-dim); }
.degree { margin-top: 0.3rem; font-weight: 600; }
.roll-feedback { margin-top: 0.6rem; font-size: 0.95rem; line-height: 1.5; color: var(--jx3-text); }
.roll-effect-summary { margin-top: 0.35rem; font-size: 0.85rem; line-height: 1.4; color: var(--jx3-text-dim); }
.cultivation-levelup { margin-top: 0.5rem; font-size: 0.95rem; font-weight: 700; color: var(--jx3-gold); font-family: 'ZCOOL XiaoWei', serif; text-align: center; }
.continue-btn { margin-top: 0.75rem; }
.post-event-feedback { margin-top: 0.75rem; padding: 0.6rem 0; border-top: 1px solid var(--jx3-border, rgba(255,255,255,0.1)); }
.post-event-feedback-title { font-size: 0.9rem; font-weight: 600; color: var(--jx3-text); margin-bottom: 0.35rem; }
.post-event-feedback-lines { font-size: 0.9rem; line-height: 1.5; color: var(--jx3-text-dim); margin-bottom: 0.5rem; }
.degree.critical_success { color: #4ade80; }
.degree.success { color: #86efac; }
.degree.fail { color: #f87171; }
.degree.critical_fail { color: #dc2626; }
.options { display: flex; flex-direction: column; gap: 0.5rem; }
.option-btn {
  padding: 0.75rem 1rem;
  text-align: left;
  background: var(--jx3-bg-card);
  border: 1px solid var(--jx3-border);
  border-left: 3px solid var(--jx3-gold-dim);
  border-radius: 8px;
  color: var(--jx3-text);
  cursor: pointer;
  font-family: inherit;
  transition: background 0.2s, border-color 0.2s, box-shadow 0.2s;
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
}
.option-arrow {
  color: var(--jx3-gold);
  font-size: 0.75rem;
}
.option-btn:hover {
  background: rgba(20, 14, 28, 0.98);
  border-color: var(--jx3-gold);
  border-left-color: var(--jx3-gold);
  box-shadow: 0 0 12px var(--jx3-gold-dim);
}
.event-empty { color: var(--jx3-text-dim); margin-bottom: 1rem; }

/* 游商交易界面 */
.event-text--trade-intro {
  border-left: none;
  padding-left: 0;
  margin-bottom: 0.75rem;
  white-space: pre-wrap;
  word-break: break-word;
  line-height: 1.65;
}
.trade-gold {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.35rem 0.6rem;
  background: var(--jx3-bg-mid);
  border: 1px solid var(--jx3-border);
  border-radius: 6px;
  margin-bottom: 1rem;
  color: var(--jx3-gold);
  font-size: 0.95rem;
}
.trade-gold .jx3-icon { color: var(--jx3-gold); }
.trade-panels {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
  margin-bottom: 1rem;
}
@media (max-width: 420px) {
  .trade-panels { grid-template-columns: 1fr; }
}
.trade-panel {
  padding: 0.75rem;
  border-radius: 8px;
}
.trade-panel-title {
  font-family: 'ZCOOL XiaoWei', serif;
  font-size: 1rem;
  color: var(--jx3-gold);
  margin: 0 0 0.5rem;
  padding-bottom: 0.35rem;
  border-bottom: 1px solid var(--jx3-border-inner);
}
.trade-list { display: flex; flex-direction: column; gap: 0.35rem; }
.trade-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  padding: 0.4rem 0;
  border-bottom: 1px solid var(--jx3-border-inner);
}
.trade-row:last-child { border-bottom: none; }
.trade-row-name {
  flex: 1;
  min-width: 0;
  font-size: 0.9rem;
  color: var(--jx3-text);
}
.trade-row-price {
  flex: 0 0 auto;
  font-size: 0.85rem;
  color: var(--jx3-gold);
}
.trade-row-btn {
  flex: 0 0 auto;
  padding: 0.25rem 0.5rem;
  font-size: 0.85rem;
}
.trade-empty {
  font-size: 0.9rem;
  color: var(--jx3-text-dim);
  margin: 0.5rem 0 0;
}
.trade-footer {
  padding-top: 0.5rem;
  border-top: 1px solid var(--jx3-border);
}
.trade-back-btn {
  width: 100%;
  padding: 0.5rem 1rem;
}
</style>
