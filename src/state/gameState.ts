import type { GameState, PlayerProfile, PlayerAttributes, CharacterStats, RollStatKey, PendingDelivery, MailEntry } from '@/types'
import { ALL_ROLL_STAT_KEYS } from '@/types'
import { ref, computed } from 'vue'
import bodyTypesData from '@/../data/bodyTypes.json'
import factionsData from '@/../data/factions.json'
import buildingsData from '@/../data/buildings.json'
import achievementsData from '@/../data/achievements.json'

const bodyTypes = bodyTypesData as { id: string; rollBonus: Record<string, number> }[]
const factions = factionsData as { id: string; rollBonus: Record<string, number> }[]
const validBuildingIds = new Set((buildingsData as { id: string }[]).map(b => b.id))

const DEFAULT_ATTRIBUTES: PlayerAttributes = {
  health: 100,
  mood: 80,
  hunger: 80,
  energy: 100,
  morality: 50
}

function getDefaultStats(): CharacterStats {
  const o: CharacterStats = {}
  ALL_ROLL_STAT_KEYS.forEach(k => { o[k] = 0 })
  return o
}

/** 根据体型与门派汇总初始人物属性（创建角色时调用） */
export function computeInitialStats(bodyTypeId: string, factionId: string): CharacterStats {
  const base = getDefaultStats()
  const body = bodyTypes.find(x => x.id === bodyTypeId)
  const faction = factions.find(x => x.id === factionId)
  const merge = (acc: CharacterStats, bonus: Record<string, number> | undefined) => {
    if (!bonus) return acc
    const next = { ...acc }
    for (const [k, v] of Object.entries(bonus)) {
      if (ALL_ROLL_STAT_KEYS.includes(k as RollStatKey)) {
        next[k as RollStatKey] = (next[k as RollStatKey] ?? 0) + v
      }
    }
    return next
  }
  return merge(merge(base, body?.rollBonus), faction?.rollBonus)
}

function createInitialState(): GameState {
  return {
    version: 1,
    profile: { name: '', bodyTypeId: '', factionId: '' },
    day: -3,
    flags: [],
    inventory: [],
    home: [
      { buildingId: 'shelter', level: 1 },
      { buildingId: 'workshop', level: 1 },
      { buildingId: 'kitchen', level: 1 },
      { buildingId: 'well', level: 1 }
    ],
    npcAffection: {},
    attributes: { ...DEFAULT_ATTRIBUTES },
    stats: getDefaultStats(),
    knownNpcs: [],
    party: [],
    gold: 200000,
    yuan: 0,
    gardenPlots: [
      { id: 'plot_1', isFlower: true },
      { id: 'plot_2', isFlower: true },
      { id: 'plot_3', isFlower: false }
    ],
    activeBuffs: [],
    homePond: { plantedDay: undefined, hasFish: false },
    pendingDeliveries: [],
    shopSelectionsUsed: 0,
    unlockedAchievements: [],
    mailbox: [],
    toiletLog: []
  }
}

const rawState = ref<GameState>(createInitialState())

export const gameState = computed(() => rawState.value)

export function setGameState(state: GameState) {
  if (state.stats == null || typeof state.stats !== 'object') {
    state = { ...state, stats: getDefaultStats() }
  }
  if (!Array.isArray(state.knownNpcs)) {
    state = { ...state, knownNpcs: [] }
  }
  if (!Array.isArray(state.party)) {
    state = { ...state, party: [] }
  }
  if (typeof state.gold !== 'number') {
    const legacy = (state as { homeCoins?: number }).homeCoins
    state = { ...state, gold: legacy != null ? legacy * 100 : 200000 }
  }
  if (typeof state.yuan !== 'number') {
    state = { ...state, yuan: 0 }
  }
  const { homeCoins: _omit, ...rest } = state as GameState & { homeCoins?: number }
  state = rest as GameState
  if (!Array.isArray(state.gardenPlots)) {
    state = { ...state, gardenPlots: [] }
  }
  if (!Array.isArray(state.activeBuffs)) {
    state = { ...state, activeBuffs: [] }
  }
  if (!state.homePond) {
    state = { ...state, homePond: { plantedDay: undefined, hasFish: false } }
  }
  if (!Array.isArray(state.pendingDeliveries)) {
    state = { ...state, pendingDeliveries: [] }
  }
  if (typeof state.shopSelectionsUsed !== 'number') {
    state = { ...state, shopSelectionsUsed: 0 }
  }
  if (Array.isArray(state.home)) {
    const home = state.home.filter(b => validBuildingIds.has(b.buildingId))
    if (home.length !== state.home.length) state = { ...state, home }
  }
  if (!Array.isArray(state.mailbox)) {
    state = { ...state, mailbox: [] }
  }
  if (!Array.isArray(state.toiletLog)) {
    state = { ...state, toiletLog: [] }
  }
  if (state.attributes && typeof (state.attributes as Record<string, unknown>).morality !== 'number') {
    state = { ...state, attributes: { ...DEFAULT_ATTRIBUTES, ...state.attributes, morality: 50 } }
  }
  rawState.value = state
}

export function resetGameState() {
  rawState.value = createInitialState()
}

export function setProfile(profile: PlayerProfile) {
  const stats = computeInitialStats(profile.bodyTypeId, profile.factionId)
  rawState.value = { ...rawState.value, profile, stats }
}

export function setDay(day: number) {
  rawState.value = { ...rawState.value, day, shopSelectionsUsed: 0 }
}

export function addFlag(flag: string) {
  if (rawState.value.flags.includes(flag)) return
  rawState.value = {
    ...rawState.value,
    flags: [...rawState.value.flags, flag]
  }
}

export function getFlags(): string[] {
  return rawState.value.flags
}

export function addInventoryItem(itemId: string, count: number) {
  const inv = [...rawState.value.inventory]
  const i = inv.findIndex(x => x.itemId === itemId)
  if (i >= 0) inv[i] = { ...inv[i], count: inv[i].count + count }
  else inv.push({ itemId, count })
  rawState.value = { ...rawState.value, inventory: inv }
}

export function removeInventoryItem(itemId: string, count: number): boolean {
  const inv = [...rawState.value.inventory]
  const i = inv.findIndex(x => x.itemId === itemId)
  if (i < 0 || inv[i].count < count) return false
  inv[i].count -= count
  if (inv[i].count <= 0) inv.splice(i, 1)
  rawState.value = { ...rawState.value, inventory: inv }
  return true
}

export function getInventoryItemCount(itemId: string): number {
  const entry = rawState.value.inventory.find(x => x.itemId === itemId)
  return entry ? entry.count : 0
}

export function setNpcAffection(npcId: string, value: number) {
  rawState.value = {
    ...rawState.value,
    npcAffection: { ...rawState.value.npcAffection, [npcId]: Math.max(0, value) }
  }
}

export function addNpcAffection(npcId: string, delta: number) {
  const current = rawState.value.npcAffection[npcId] ?? 0
  setNpcAffection(npcId, current + delta)
}

/** 每日事件配额 */
export const DAILY_EVENT_QUOTA = 4

export function getDailyEventsRemaining(): number {
  const used = rawState.value.dailyEventsUsed ?? 0
  return Math.max(0, DAILY_EVENT_QUOTA - used)
}

export function incrementDailyEventsUsed() {
  const used = (rawState.value.dailyEventsUsed ?? 0) + 1
  rawState.value = { ...rawState.value, dailyEventsUsed: used }
}

export function consumeAllDailyEvents() {
  rawState.value = { ...rawState.value, dailyEventsUsed: DAILY_EVENT_QUOTA }
}

export function addDailyNpcTalk(npcId: string, npcName: string, affectionGained: number) {
  const log = rawState.value.dailyNpcTalkLog ?? []
  const existing = log.findIndex(e => e.npcId === npcId)
  const next = existing >= 0
    ? log.map((e, i) => i === existing ? { ...e, affectionGained: e.affectionGained + affectionGained } : e)
    : [...log, { npcId, npcName, affectionGained }]
  rawState.value = { ...rawState.value, dailyNpcTalkLog: next }
}

export function resetDailyTracking() {
  rawState.value = {
    ...rawState.value,
    dailyEventsUsed: 0,
    dailyNpcTalkLog: []
  }
}

export function setAttributes(attrs: Partial<PlayerAttributes>) {
  rawState.value = {
    ...rawState.value,
    attributes: { ...rawState.value.attributes, ...attrs }
  }
}

export function getAttributes(): PlayerAttributes {
  return rawState.value.attributes
}

export function getStats(): CharacterStats {
  const s = rawState.value.stats
  const base = getDefaultStats()
  if (!s || Object.keys(s).length === 0) return { ...base }
  return { ...base, ...s }
}

export function setStats(stats: CharacterStats) {
  rawState.value = {
    ...rawState.value,
    stats: { ...getDefaultStats(), ...rawState.value.stats, ...stats }
  }
}

export function applyStatDelta(delta: CharacterStats) {
  const current = getStats()
  const next: CharacterStats = {}
  ALL_ROLL_STAT_KEYS.forEach(k => {
    const v = (current[k] ?? 0) + (delta[k] ?? 0)
    if (v !== 0) next[k] = v
  })
  setStats(next)
}

// ─── 修为系统 ───
export interface CultivationLevelDef {
  level: number
  name: string
  expRequired: number
}

export const CULTIVATION_LEVELS: CultivationLevelDef[] = [
  { level: 1, name: '初窥门径', expRequired: 0 },
  { level: 2, name: '略知一二', expRequired: 30 },
  { level: 3, name: '小有所成', expRequired: 80 },
  { level: 4, name: '驾轻就熟', expRequired: 150 },
  { level: 5, name: '融会贯通', expRequired: 250 },
  { level: 6, name: '炉火纯青', expRequired: 400 },
  { level: 7, name: '出神入化', expRequired: 600 },
  { level: 8, name: '返璞归真', expRequired: 850 },
  { level: 9, name: '天人合一', expRequired: 1150 },
  { level: 10, name: '登峰造极', expRequired: 1500 }
]

export function getCultivationLevel(): number {
  return rawState.value.cultivationLevel ?? 1
}

export function getCultivationExp(): number {
  return rawState.value.cultivationExp ?? 0
}

export function getCultivationLevelDef(): CultivationLevelDef {
  const lv = getCultivationLevel()
  return CULTIVATION_LEVELS.find(l => l.level === lv) ?? CULTIVATION_LEVELS[0]
}

export function getNextCultivationLevelDef(): CultivationLevelDef | null {
  const lv = getCultivationLevel()
  return CULTIVATION_LEVELS.find(l => l.level === lv + 1) ?? null
}

export interface CultivationResult {
  leveledUp: boolean
  newLevel: number
  levelName: string
  statGained?: string
}

const LEVELUP_STAT_ROTATION: RollStatKey[] = [
  'combat', 'strength', 'perception', 'agility', 'insight',
  'survival', 'charm', 'scout', 'luck', 'heal'
]

export function awardCultivationExp(amount: number): CultivationResult {
  if (amount <= 0) return { leveledUp: false, newLevel: getCultivationLevel(), levelName: getCultivationLevelDef().name }
  const curExp = getCultivationExp() + amount
  const curLevel = getCultivationLevel()
  let newLevel = curLevel
  for (const def of CULTIVATION_LEVELS) {
    if (curExp >= def.expRequired) newLevel = def.level
  }
  rawState.value = { ...rawState.value, cultivationExp: curExp, cultivationLevel: newLevel }
  if (newLevel > curLevel) {
    const stat = LEVELUP_STAT_ROTATION[(newLevel - 1) % LEVELUP_STAT_ROTATION.length]
    applyStatDelta({ [stat]: 1 })
    const def = CULTIVATION_LEVELS.find(l => l.level === newLevel)!
    return { leveledUp: true, newLevel, levelName: def.name, statGained: stat }
  }
  const def = CULTIVATION_LEVELS.find(l => l.level === newLevel)!
  return { leveledUp: false, newLevel, levelName: def.name }
}

// ─── 事件去重 ───
const RECENT_EVENT_CAP = 10

export function getRecentEventIds(): string[] {
  return rawState.value.recentEventIds ?? []
}

export function addRecentEventId(id: string) {
  const list = [...(rawState.value.recentEventIds ?? []), id]
  if (list.length > RECENT_EVENT_CAP) list.splice(0, list.length - RECENT_EVENT_CAP)
  rawState.value = { ...rawState.value, recentEventIds: list }
}

const MAX_PARTY_SIZE = 2

export function addKnownNpc(npcId: string) {
  const list = rawState.value.knownNpcs ?? []
  if (list.includes(npcId)) return
  rawState.value = {
    ...rawState.value,
    knownNpcs: [...list, npcId]
  }
}

export function isNpcKnown(npcId: string): boolean {
  return rawState.value.knownNpcs?.includes(npcId) ?? false
}

export function getKnownNpcs(): string[] {
  return rawState.value.knownNpcs ?? []
}

export function getParty(): string[] {
  return rawState.value.party ?? []
}

export function setParty(npcIds: string[]) {
  const unique = Array.from(new Set(npcIds)).slice(0, MAX_PARTY_SIZE)
  rawState.value = {
    ...rawState.value,
    party: unique
  }
}

export function addToParty(npcId: string) {
  const current = getParty()
  if (current.includes(npcId)) return
  const next = [...current, npcId].slice(0, MAX_PARTY_SIZE)
  setParty(next)
}

export function removeFromParty(npcId: string) {
  const next = getParty().filter(id => id !== npcId)
  setParty(next)
}

export function isInParty(npcId: string): boolean {
  return getParty().includes(npcId)
}

export function getMailbox(): MailEntry[] {
  return rawState.value.mailbox ?? []
}

export function addMailEntry(entry: Omit<MailEntry, 'id' | 'read'>) {
  const id = `mail_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
  const list = rawState.value.mailbox ?? []
  rawState.value = {
    ...rawState.value,
    mailbox: [...list, { ...entry, id, read: false }]
  }
}

export function markMailRead(id: string) {
  const list = rawState.value.mailbox ?? []
  const idx = list.findIndex(m => m.id === id)
  if (idx < 0) return
  const next = list.map((m, i) => (i === idx ? { ...m, read: true } : m))
  rawState.value = { ...rawState.value, mailbox: next }
}

export function claimMailReward(id: string): boolean {
  const list = rawState.value.mailbox ?? []
  const idx = list.findIndex(m => m.id === id)
  if (idx < 0) return false
  const mail = list[idx]
  if (mail.reward) {
    addInventoryItem(mail.reward.itemId, mail.reward.count)
  }
  const next = list.map((m, i) => (i === idx ? { ...m, read: true } : m))
  rawState.value = { ...rawState.value, mailbox: next }
  return true
}

/** 1 砖 = 10000 金 */
export const GOLD_PER_BRICK = 10000

export function getGold(): number {
  return rawState.value.gold ?? 0
}

export function addGold(amount: number) {
  if (!amount) return
  const next = Math.max(0, (rawState.value.gold ?? 0) + amount)
  rawState.value = { ...rawState.value, gold: next }
}

export function spendGold(amount: number): boolean {
  const current = getGold()
  if (amount <= 0) return true
  if (current < amount) return false
  rawState.value = { ...rawState.value, gold: current - amount }
  return true
}

export function getYuan(): number {
  return rawState.value.yuan ?? 0
}

export function addYuan(amount: number) {
  if (!amount) return
  const next = Math.max(0, (rawState.value.yuan ?? 0) + amount)
  rawState.value = { ...rawState.value, yuan: next }
}

export function spendYuan(amount: number): boolean {
  const current = getYuan()
  if (amount <= 0) return true
  if (current < amount) return false
  rawState.value = { ...rawState.value, yuan: current - amount }
  return true
}

export function getActiveBuffs(): NonNullable<GameState['activeBuffs']> {
  const list = rawState.value.activeBuffs ?? []
  const day = rawState.value.day
  const filtered = list.filter(b => b.untilDay > day)
  if (filtered.length !== list.length) {
    rawState.value = { ...rawState.value, activeBuffs: filtered }
  }
  return filtered
}

export function addBuff(effectTag: string, durationDays: number) {
  if (durationDays <= 0) return
  const day = rawState.value.day
  const untilDay = day + durationDays
  const list = rawState.value.activeBuffs ?? []
  rawState.value = {
    ...rawState.value,
    activeBuffs: [...list, { effectTag, untilDay }]
  }
}

export function getHomePond() {
  return rawState.value.homePond ?? { plantedDay: undefined, hasFish: false }
}

export function stockHomePond() {
  const pond = getHomePond()
  rawState.value = {
    ...rawState.value,
    homePond: { plantedDay: rawState.value.day, hasFish: true }
  }
}

export function canFishFromPond(): boolean {
  const pond = getHomePond()
  if (!pond.hasFish || pond.plantedDay == null) return false
  const day = rawState.value.day
  return day - pond.plantedDay >= 2
}

export function clearPondFish() {
  const pond = getHomePond()
  rawState.value = {
    ...rawState.value,
    homePond: { ...pond, hasFish: false }
  }
}

export function setHomeBuildings(buildings: GameState['home']) {
  rawState.value = { ...rawState.value, home: buildings }
}

export function upgradeBuilding(buildingId: string): boolean {
  const home = [...rawState.value.home]
  const i = home.findIndex(x => x.buildingId === buildingId)
  if (i < 0) {
    home.push({ buildingId, level: 1 })
  } else {
    home[i] = { ...home[i], level: home[i].level + 1 }
  }
  rawState.value = { ...rawState.value, home }
  return true
}

export function getBuildingLevel(buildingId: string): number {
  const b = rawState.value.home.find(x => x.buildingId === buildingId)
  return b ? b.level : 0
}

function applyAchievementReward(reward: { itemId?: string; count?: number; gold?: number } | { itemId?: string; count?: number; gold?: number }[]) {
  const list = Array.isArray(reward) ? reward : [reward]
  for (const r of list) {
    if (r.itemId != null && (r.count ?? 0) > 0) addInventoryItem(r.itemId, r.count!)
    if ((r.gold ?? 0) > 0) addGold(r.gold!)
  }
}

export function unlockAchievement(achievementId: string) {
  if (rawState.value.unlockedAchievements.includes(achievementId)) return
  const achievements = achievementsData as { id: string; reward?: { itemId?: string; count?: number; gold?: number } | { itemId?: string; count?: number; gold?: number }[] }[]
  const ach = achievements.find(a => a.id === achievementId)
  rawState.value = {
    ...rawState.value,
    unlockedAchievements: [...rawState.value.unlockedAchievements, achievementId]
  }
  if (ach?.reward && Object.keys(ach.reward).length > 0) applyAchievementReward(ach.reward)
}

export function setEnding(endingId: string) {
  rawState.value = {
    ...rawState.value,
    ended: true,
    endingId
  }
}

export function getRawState(): GameState {
  return rawState.value
}

export function getPendingDeliveries(): PendingDelivery[] {
  return rawState.value.pendingDeliveries ?? []
}

export function setPendingDeliveries(list: PendingDelivery[]) {
  rawState.value = { ...rawState.value, pendingDeliveries: list }
}

export function setLastPddDeliveryBadRate(rate: number) {
  rawState.value = { ...rawState.value, lastPddDeliveryBadRate: rate }
}

export function getLastPddDeliveryBadRate(): number | undefined {
  return rawState.value.lastPddDeliveryBadRate
}

export function clearLastPddDeliveryBadRate() {
  const { lastPddDeliveryBadRate: _, ...rest } = rawState.value
  rawState.value = { ...rest } as GameState
}

export function addToiletLog(day: number, hadPaper: boolean) {
  const log = rawState.value.toiletLog ?? []
  rawState.value = { ...rawState.value, toiletLog: [...log, { day, hadPaper }] }
}

export function addPendingDelivery(order: PendingDelivery) {
  const list = getPendingDeliveries()
  rawState.value = { ...rawState.value, pendingDeliveries: [...list, order] }
}
