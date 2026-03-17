// 体型
export interface BodyTypeDef {
  id: string
  name: string
  description: string
  rollBonus: Record<string, number>  // 判定类型 -> 加成
}

// 门派
export interface FactionDef {
  id: string
  name: string
  description: string
  rollBonus: Record<string, number>
}

// 玩家档案（创建时确定）
export interface PlayerProfile {
  name: string
  bodyTypeId: string
  factionId: string
}

// 物品
export interface ItemDef {
  id: string
  name: string
  type: 'food' | 'water' | 'medicine' | 'material' | 'weapon' | 'armor' | 'special' | 'seed'
  description: string
  rollBonus?: Record<string, number>
}

export interface ItemUsageEffect {
  itemId: string
  /** 使用后属性变化（可正可负） */
  attributeDelta?: Partial<PlayerAttributes>
  /** 使用后设置的标记（简单起见，仅支持添加，不支持移除） */
  flagsToAdd?: string[]
  /** 使用后添加的临时增益 buff 标签（沿用 activeBuffs / roll 中使用的 effectTag） */
  buffsToAdd?: { effectTag: string; durationDays: number }[]
  /** 使用后立刻跳转的事件 id（可选） */
  triggerEventId?: string
  /** 每次使用消耗的数量，默认 1；为 0 表示不消耗（可重复使用，如电脑、充电宝） */
  consumedCount?: number
  /** 仅提示文案（不消耗、不跳转事件时展示，用于说明物品用途） */
  hintMessage?: string
}

export interface InventoryItem {
  itemId: string
  count: number
}

export interface PendingDeliveryItem {
  itemId: string
  count: number
}

export interface PendingDelivery {
  id: string
  source: 'jd' | 'pdd'
  arrivalDay: number
  items: PendingDeliveryItem[]
}

// 判定属性键（与事件/体型 roll 类型一致）
export type RollStatKey =
  | 'strength' | 'charm' | 'perception' | 'agility' | 'combat' | 'persuade'
  | 'insight' | 'scout' | 'survival' | 'luck' | 'heal'

/** 所有判定属性键，用于默认值与遍历 */
export const ALL_ROLL_STAT_KEYS: RollStatKey[] = [
  'strength', 'charm', 'perception', 'agility', 'combat', 'persuade',
  'insight', 'scout', 'survival', 'luck', 'heal'
]

/** 判定属性中文名（用于面板展示） */
export const ROLL_STAT_LABELS: Record<RollStatKey, string> = {
  strength: '力量',
  charm: '魅力',
  perception: '感知',
  agility: '敏捷',
  combat: '武斗',
  persuade: '说服',
  insight: '洞察',
  scout: '侦察',
  survival: '生存',
  luck: '幸运',
  heal: '医术'
}

// 人物属性（参与 roll 判定的数值）
export type CharacterStats = Partial<Record<RollStatKey, number>>

// 事件选项
export interface EventOption {
  id: string
  text: string
  nextEventId?: string
  /** 展示条件。type 含：item, flag, buildingLevel, npcAffection, faction, moralityMin/Max, goldMin, yuanMin, hasBuff；今日行动分支用 moodMin/Max, energyMin/Max, hungerMin/Max, healthMin/Max（value 为阈值）。 */
  condition?: { type: string; key?: string; value?: number | string }
  roll?: { type: string; dc: number }
  successEventId?: string
  failEventId?: string
  reward?: { itemId: string; count: number }[]
  cost?: { itemId: string; count: number }[]
  npcAffection?: { npcId: string; delta: number }[]
  setFlag?: string
  /** 若已存在该 flag 则隐藏此选项（用于“只做一次”的续写事件） */
  requireNoFlag?: string
  attributeDelta?: Partial<Record<keyof PlayerAttributes, number>>
  statDelta?: CharacterStats
  /** 通过该选项结识的 NPC id */
  meetNpc?: string
  /** 金变动（剑三/六爷等，正数为获得，负数为消耗），10000 金 = 1 砖 */
  goldDelta?: number
  /** 元变动（非剑三 NPC 普通钱，正数为获得，负数为消耗），1 两黄金 = 1000 元 */
  yuanDelta?: number
  /** 购物大行动次数变动（用于限制三天内总共仅有若干次购物行动） */
  shopSelectionDelta?: number
  /** 选项文案按 NPC 好感档位变化（事件有 NPC 时：0–20 low，21–50 mid，51+ high） */
  textByAffection?: EventDefTextByAffection
  /** 体力 < 30 时展示的选项文案 */
  textIfLowEnergy?: string
  /** 心情 < 40 时展示的选项文案 */
  textIfLowMood?: string
  /** 生命 < 50 时展示的选项文案 */
  textIfLowHealth?: string
  /** 饥饿 < 40 时展示的选项文案 */
  textIfLowHunger?: string
  /** 道德 >= 70 时展示的选项文案 */
  textIfHighMorality?: string
  /** 道德 <= 30 时展示的选项文案 */
  textIfLowMorality?: string
  /** 骰点成功时生效：获得物品 */
  onSuccessReward?: { itemId: string; count: number }[]
  /** 骰点成功时生效：属性变化 */
  onSuccessAttributeDelta?: Partial<Record<keyof PlayerAttributes, number>>
  /** 骰点成功时生效：金变动 */
  onSuccessGoldDelta?: number
  /** 骰点成功时生效：元变动 */
  onSuccessYuanDelta?: number
  /** 骰点成功时生效：NPC 好感 */
  onSuccessNpcAffection?: { npcId: string; delta: number }[]
  /** 骰点成功时生效：添加 buff */
  onSuccessBuffsToAdd?: { effectTag: string; durationDays: number }[]
  /** 骰点成功时生效：设置 flag */
  onSuccessSetFlag?: string
  /** 骰点失败时生效：属性变化（惩罚） */
  onFailAttributeDelta?: Partial<Record<keyof PlayerAttributes, number>>
  /** 骰点失败时生效：金变动（可为负） */
  onFailGoldDelta?: number
  /** 骰点失败时生效：元变动（可为负） */
  onFailYuanDelta?: number
  /** 骰点失败时生效：添加 debuff */
  onFailBuffsToAdd?: { effectTag: string; durationDays: number }[]
  /** 骰点失败时生效：失去物品 */
  onFailCost?: { itemId: string; count: number }[]
  /** 骰点失败时生效：设置 flag */
  onFailSetFlag?: string
  /** 骰点成功时在结果区展示的后果描述（晋江/番茄风），缺省时用默认兜底句 */
  successFeedbackText?: string
  /** 骰点失败时在结果区展示的后果描述（晋江/番茄风），缺省时用默认兜底句 */
  failFeedbackText?: string
}

/** 战斗结果等事件按队友好感档位展示的文案（low/mid/high） */
export interface EventDefTextByAffection {
  low?: string
  mid?: string
  high?: string
}

// 事件
export interface EventDef {
  id: string
  title?: string
  text: string
  options: EventOption[]
  /** 有队友时展示的替代正文（战斗/救援等） */
  textParty?: string
  /** 有队友时按首位队友好感档位展示的正文（0-20 low, 21-50 mid, 51+ high） */
  textPartyByAffection?: EventDefTextByAffection
  /** 有队友时按首位队友 npcId 与好感档位展示的正文（优先于 textPartyByAffection） */
  textByNpcId?: Record<string, EventDefTextByAffection>
  /** 事件插图路径，如 /assets/events/mainline.jpg */
  illustration?: string
  dayRange?: [number, number]
  weight?: number
  requireFlag?: string
  requireFaction?: string
  once?: boolean
  /** hub 情境化开场：同行时首段 */
  textIfParty?: string
  /** hub 情境化开场：体力/健康低时首段 */
  textIfLowHealth?: string
  /** hub 情境化开场：心情低时首段 */
  textIfLowMood?: string
  /** hub 情境化开场：多日未见时首段 */
  textIfLongAbsence?: string
  /** 队伍中必须包含此 NPC id 时才进入事件池 */
  partyHas?: string
}

// NPC
/** 邀请同行 8 档 key：同意 4 档 + 拒绝 4 档 */
export type InviteDialogueKey =
  | 'acceptHighest' | 'acceptHigh' | 'acceptMid' | 'acceptLow'
  | 'refuseHighest' | 'refuseHigh' | 'refuseMid' | 'refuseLow'

/** 每档可为单句或多句随机取一 */
export type InviteDialogueLine = string | string[]

/** 邀请同行对话档位：8 档 + 兼容旧 5 档 key */
export interface NpcInviteDialogues {
  acceptHighest?: InviteDialogueLine
  acceptHigh?: InviteDialogueLine
  acceptMid?: InviteDialogueLine
  acceptLow?: InviteDialogueLine
  refuseHighest?: InviteDialogueLine
  refuseHigh?: InviteDialogueLine
  refuseMid?: InviteDialogueLine
  refuseLow?: InviteDialogueLine
}

/** 玩家侧邀请开场白，按档位配置，缺省用「你向【名字】提出同行。」 */
export interface NpcInvitePlayerIntros {
  [K in InviteDialogueKey]?: InviteDialogueLine
}

/** 送礼收礼对话档位：按好感档配置，缺省用通用句 */
export type GiftDialogueKey = 'giftAcceptLow' | 'giftAcceptMid' | 'giftAcceptHigh' | 'giftAcceptHighest'
export interface NpcGiftDialogues {
  giftAcceptLow?: string
  giftAcceptMid?: string
  giftAcceptHigh?: string
  giftAcceptHighest?: string
}

export interface NpcDef {
  id: string
  name: string
  description: string
  avatar?: string
  eventIds?: string[]
  /** 判定属性（只读，用于展示与后续对抗检定） */
  rollBonus?: Record<string, number>
  /** 同意同行所需最低好感，缺省 101 */
  inviteAcceptMin?: number
  /** 邀请同行时按档位展示的回应文案 */
  inviteDialogues?: NpcInviteDialogues
  /** 玩家侧邀请开场白，按档位；缺省则用默认句 */
  invitePlayerIntros?: NpcInvitePlayerIntros
  /** 喜好物 itemId，送礼时送上此物可加好感；不设则不可送礼（如六爷） */
  favoriteItemId?: string
  /** 送礼时按好感档位展示的收礼反应 */
  giftDialogues?: NpcGiftDialogues
}

// 成就
export interface AchievementDef {
  id: string
  name: string
  description: string
  condition: { type: string; [k: string]: unknown }
  reward?: { type: string; [k: string]: unknown }
}

// 家园建筑
export interface BuildingDef {
  id: string
  name: string
  description: string
  maxLevel: number
  upgradeCost: { itemId: string; count: number }[]
  dailyOutput?: { itemId: string; count: number }[]
  rollBonus?: Record<string, number>
}

export interface BuildingState {
  buildingId: string
  level: number
}

// 养成属性
export interface PlayerAttributes {
  health: number
  mood: number
  hunger: number
  energy: number
  /** 道德（0～100），影响分支与结局 */
  morality: number
}

/** 信箱中的一封邮件（NPC 来信或礼物） */
export interface MailEntry {
  id: string
  npcId: string
  type: 'letter' | 'gift'
  title: string
  body: string
  sendDay: number
  read: boolean
  reward?: { itemId: string; count: number }
}

// 完整存档状态
export interface GameState {
  version: number
  profile: PlayerProfile
  day: number
  flags: string[]
  inventory: InventoryItem[]
  home: BuildingState[]
  npcAffection: Record<string, number>
  attributes: PlayerAttributes
  /** 人物属性（判定用，参与 roll） */
  stats: CharacterStats
  /** 已结识的 NPC id 列表 */
  knownNpcs: string[]
  /** 当前队伍（同行 NPC）id 列表 */
  party: string[]
  /** 金（剑网三流通货币），10000 金 = 1 砖 */
  gold: number
  /** 元（普通钱，与非剑三 NPC 交易用），1 两黄金可兑 1000 元 */
  yuan: number
  /** 家园种植地块状态 */
  gardenPlots?: { id: string; seedId?: string; plantedDay?: number; isFlower: boolean }[]
  /** 当前生效的香膏/酒类增益 */
  activeBuffs?: { effectTag: string; untilDay: number }[]
  /** 家园鱼塘状态 */
  homePond?: {
    plantedDay?: number
    hasFish?: boolean
  }
  /** 待配送的网购订单（狗东 / 拼夕夕） */
  pendingDeliveries?: PendingDelivery[]
  /** 当前这一天已经使用的购物大行动次数（每天重置） */
  shopSelectionsUsed?: number
  /** 今日拼夕夕到货的不良品率（5%~20%，用于到货事件展示，展示后清除） */
  lastPddDeliveryBadRate?: number
  unlockedAchievements: string[]
  lastEventId?: string
  ended?: boolean
  endingId?: string
  /** 家园信箱：NPC 来信与礼物 */
  mailbox?: MailEntry[]
  /** 上次进入各 NPC hub 时的游戏天数，用于情境化开场 */
  lastNpcHubVisitDay?: Record<string, number>
  /** 各 NPC 最近若干次「随便聊聊」触发的 eventId 列表（用于随机去重） */
  lastNpcRandomEventIds?: Record<string, string[]>
  /** 厕所日志：每次如厕记录 { day, hadPaper } */
  toiletLog?: { day: number; hadPaper: boolean }[]
  /** 当日已使用的事件次数（每日重置，上限 4） */
  dailyEventsUsed?: number
  /** 当日与 NPC 交谈记录（用于「一天都在与 XXX 在一起」总结） */
  dailyNpcTalkLog?: { npcId: string; npcName: string; affectionGained: number }[]
  /** 修为经验值 */
  cultivationExp?: number
  /** 修为等级（1-10） */
  cultivationLevel?: number
  /** 最近触发的事件 id（FIFO，用于去重，上限 10） */
  recentEventIds?: string[]
}
