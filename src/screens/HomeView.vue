<template>
  <div class="home-screen screen-bg" :style="homeScreenBgStyle">
    <div class="screen-bg-overlay" aria-hidden="true"></div>
    <div class="home-screen-content">
    <div class="state-ref">{{ gameState.day }}</div>
    <h1 class="screen-title">家园</h1>
    <p class="hint">建设与升级设施，获得每日产出与加成。</p>
    <div class="buildings">
      <div v-for="def in buildingDefs" :key="def.id" class="building-card jx3-panel">
        <div class="name">{{ def.name }}{{ def.id !== 'kitchen' ? ' 等级 ' + getLevel(def.id) : '' }}</div>
        <p class="desc">{{ def.description }}</p>
        <p v-if="def.id === 'shelter'" class="daily-output">{{ shelterDailyOutputText(def) }}</p>
        <div v-if="getLevel(def.id) < def.maxLevel && def.id !== 'workshop'" class="upgrade">
          <button class="facility-btn" data-sound="craft" :disabled="!canUpgrade(def)" @click="upgrade(def)">
            <Jx3Icons name="upgrade" :size="18" />
            升级（{{ upgradeCostText(def) }}）
          </button>
        </div>
        <div v-else-if="def.id === 'kitchen'" class="upgrade facility-actions">
          <button class="facility-btn" data-sound="sizzle" @click="openCookMenu"><Jx3Icons name="cook" :size="18" /> 做菜</button>
          <button class="facility-btn" data-sound="pour" @click="openWineMenu"><Jx3Icons name="wine" :size="18" /> 酿酒</button>
        </div>
        <div v-if="def.id === 'workshop'" class="upgrade facility-actions">
          <button v-if="getLevel(def.id) < def.maxLevel" class="facility-btn" data-sound="craft" :disabled="!canUpgrade(def)" @click="upgrade(def)">
            <Jx3Icons name="upgrade" :size="18" />
            升级（{{ upgradeCostText(def) }}）
          </button>
          <button v-if="getLevel(def.id) >= 1" class="facility-btn" data-sound="craft" @click="openPerfumeMenu"><Jx3Icons name="perfume" :size="18" /> 制作香膏</button>
        </div>
      </div>
    </div>

    <div class="garden">
      <h2 class="jx3-heading">农田</h2>
      <p class="hint">在农田种粮种菜种花，自给自足。</p>
      <div class="plots">
        <div v-for="(plot, index) in gardenPlots" :key="plot.id" class="plot-card jx3-panel">
          <div class="plot-name">
            农田 {{ index + 1 }}
          </div>
          <div v-if="!plot.seedId" class="plot-state empty">
            空地
          </div>
          <div v-else-if="isMature(plot)" class="plot-state ready">
            已成熟，可收获 {{ seedInfo(plot)?.yieldName }}
          </div>
          <div v-else class="plot-state growing">
            <span v-if="progress(plot)">
              生长中（第 {{ progress(plot)!.current }} / {{ progress(plot)!.total }} 天）
            </span>
            <span v-else>生长中</span>
          </div>
          <div class="plot-actions">
            <button
              class="facility-btn"
              data-sound="dig"
              :disabled="!!plot.seedId"
              @click="openPlantMenu(plot.id)"
            >
              <Jx3Icons name="seed" :size="18" />
              {{ plot.seedId ? '已种植' : '种植' }}
            </button>
            <button
              class="facility-btn"
              data-sound="dig"
              :disabled="!isMature(plot)"
              @click="harvest(plot.id)"
            >
              <Jx3Icons name="harvest" :size="18" />
              收获
            </button>
          </div>
        </div>
      </div>

      <p v-if="harvestResultMessage" class="harvest-result">{{ harvestResultMessage }}</p>

      <div class="garden-actions">
        <div class="garden-actions-row">
          <button class="home-action-btn" data-sound="toilet" @click="goToilet">
            <Jx3Icons name="toilet" :size="20" />
            上厕所
          </button>
          <button class="home-action-btn" data-sound="page" @click="$router.push('/toilet-log')">
            <Jx3Icons name="mail" :size="20" />
            厕所日志
          </button>
        </div>
        <div class="garden-actions-row">
          <button class="home-action-btn" data-sound="splash" @click="$router.push('/fishing')">
            <Jx3Icons name="fish" :size="20" />
            去后院水边钓鱼
          </button>
          <button class="home-action-btn" @click="openMailbox">
            <Jx3Icons name="mail" :size="20" />
            查看信箱
            <span v-if="unreadCount > 0" class="mail-badge">{{ unreadCount }}</span>
          </button>
        </div>
      </div>

      <div v-if="showPlantModal" class="modal" @click.self="closePlantMenu">
        <div class="modal-content modal-content--plant jx3-panel">
          <h3>选择要种的种子</h3>
          <p class="hint">种植将消耗背包中对应种子 x1。种子可从游商六爷处用金购买。</p>
          <p v-if="plantMessage" class="plant-message" :class="{ error: plantMessageIsError }">{{ plantMessage }}</p>
          <div class="seed-list">
            <button
              v-for="seed in seeds"
              :key="seed.id"
              class="jx3-btn seed-btn"
              data-sound="dig"
              :disabled="getSeedCount(seed.id) < 1"
              :title="getSeedCount(seed.id) < 1 ? '种子不足' : undefined"
              @click="plantSeed(seed.id)"
            >
              {{ seed.name }}（{{ seedTypeLabel(seed.type) }}）
              <span class="seed-count">×{{ getSeedCount(seed.id) }}</span>
            </button>
          </div>
          <button class="jx3-btn modal-close-btn" @click="closePlantMenu">取消</button>
        </div>
      </div>

      <div v-if="showCookModal" class="modal" @click.self="closeCookMenu">
        <div class="modal-content modal-content--plant jx3-panel">
          <h3>厨房 · 做菜</h3>
          <p class="hint">选择菜谱，消耗原料后随机产出不同品质的菜品，菜品可食用并获得 1 日 buff。</p>
          <p v-if="cookResultMessage" class="plant-message">{{ cookResultMessage }}</p>
          <div class="seed-list">
            <button
              v-for="recipe in cookableRecipes"
              :key="recipe.id"
              class="jx3-btn seed-btn"
              data-sound="sizzle"
              @click="doCook(recipe)"
            >
              {{ recipe.name }}（{{ recipeIngredientsText(recipe) }}）
            </button>
          </div>
          <p v-if="cookableRecipes.length === 0" class="hint">当前没有足够原料可做菜。</p>
          <button class="jx3-btn modal-close-btn" @click="closeCookMenu">关闭</button>
        </div>
      </div>

      <div v-if="showWineModal" class="modal" @click.self="closeWineMenu">
        <div class="modal-content modal-content--plant jx3-panel">
          <h3>厨房 · 酿酒</h3>
          <p class="hint">一份水果加一份稻米或麦子可酿出一种酒，酒可于背包中使用。</p>
          <p v-if="wineResultMessage" class="plant-message">{{ wineResultMessage }}</p>
          <div class="seed-list">
            <button
              v-for="recipe in brewableWineRecipes"
              :key="recipe.id"
              class="jx3-btn seed-btn"
              data-sound="pour"
              @click="doBrewWine(recipe)"
            >
              {{ recipe.name }}（{{ wineIngredientsText(recipe) }}）
            </button>
          </div>
          <p v-if="brewableWineRecipes.length === 0" class="hint">当前没有足够原料可酿酒。</p>
          <button class="jx3-btn modal-close-btn" @click="closeWineMenu">关闭</button>
        </div>
      </div>

      <div v-if="showPerfumeModal" class="modal" @click.self="closePerfumeMenu">
        <div class="modal-content modal-content--plant jx3-panel">
          <h3>工坊 · 制作香膏</h3>
          <p class="hint">消耗种植所得的花制作香膏；制作后可于背包中使用，获得 1 日增益。</p>
          <p v-if="perfumeResultMessage" class="plant-message">{{ perfumeResultMessage }}</p>
          <div class="seed-list">
            <button
              v-for="recipe in craftablePerfumeRecipes"
              :key="recipe.id"
              class="jx3-btn seed-btn"
              data-sound="craft"
              @click="doCraftPerfume(recipe)"
            >
              {{ recipe.name }}（{{ perfumeIngredientsText(recipe) }}）
            </button>
          </div>
          <p v-if="craftablePerfumeRecipes.length === 0" class="hint">当前没有足够的花可制作香膏。</p>
          <button class="jx3-btn modal-close-btn" @click="closePerfumeMenu">关闭</button>
        </div>
      </div>

      <div v-if="showMailModal" class="modal" @click.self="closeMailbox">
        <div class="modal-content modal-content--mail jx3-panel">
          <h3>信箱</h3>
          <template v-if="selectedMail">
            <div class="mail-detail">
              <p class="mail-detail-title">{{ selectedMail.title }}</p>
              <p class="mail-detail-meta">{{ npcName(selectedMail.npcId) }} · 末世后第 {{ selectedMail.sendDay }} 天</p>
              <p class="mail-detail-body">{{ selectedMail.body }}</p>
              <div class="mail-detail-actions">
                <template v-if="selectedMail.reward && !selectedMail.read">
                  <button type="button" class="jx3-btn" @click="claimAndClose(selectedMail.id)">领取</button>
                </template>
                <template v-else>
                  <button type="button" class="jx3-btn" @click="markReadAndBack(selectedMail.id)">已读</button>
                </template>
                <button type="button" class="jx3-btn" @click="selectedMail = null">返回列表</button>
              </div>
            </div>
          </template>
          <template v-else>
            <p v-if="sortedMailbox.length === 0" class="hint">暂无信件。</p>
            <ul v-else class="mail-list">
              <li
                v-for="m in sortedMailbox"
                :key="m.id"
                class="mail-list-item"
                :class="{ unread: !m.read }"
                @click="selectedMail = m"
              >
                <span class="mail-sender">{{ npcName(m.npcId) }}</span>
                <span class="mail-title">{{ m.title }}</span>
                <span class="mail-meta">末世后第 {{ m.sendDay }} 天</span>
                <span v-if="m.reward && !m.read" class="mail-reward-hint">附有礼物</span>
                <span v-else-if="!m.read" class="mail-unread">未读</span>
              </li>
            </ul>
            <button type="button" class="jx3-btn modal-close-btn" @click="closeMailbox">关闭</button>
          </template>
        </div>
      </div>
    </div>

    <button class="jx3-btn back-btn" @click="$router.push('/daily')"><Jx3Icons name="back" :size="18" /> 返回</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import type { BuildingDef } from '@/types'
import buildingsData from '@/../data/buildings.json'
import itemsData from '@/../data/items.json'
import { gameState, getBuildingLevel, upgradeBuilding, getInventoryItemCount, removeInventoryItem, addInventoryItem, addBuff, addToiletLog, getFlags, setGameState, getRawState, getMailbox, markMailRead, claimMailReward } from '@/state/gameState'
import { getGardenSeeds, isPlotMature, getPlotProgress } from '@/systems/garden'
import { performRoll } from '@/systems/roll'
import { getRecipes, canCook, cook, type Recipe } from '@/systems/cooking'
import { getPerfumeRecipes, canCraftPerfume, craftPerfume, type PerfumeRecipe } from '@/systems/perfumeCraft'
import { getWineRecipes, canBrewWine, brewWine, type WineRecipe } from '@/systems/wineBrew'
import type { MailEntry } from '@/types'
import npcsData from '@/../data/npcs.json'
import Jx3Icons from '@/components/Jx3Icons.vue'

const router = useRouter()
const npcList = npcsData as { id: string; name: string }[]
const npcNameMap = new Map(npcList.map(n => [n.id, n.name]))
const buildingDefs = buildingsData as BuildingDef[]
const itemDefs = itemsData as { id: string; name: string }[]
const seeds = getGardenSeeds()
const itemNameMap = new Map(itemDefs.map(item => [item.id, item.name]))

const TOILET_MERCHANT_CHANCE = 0.28
const STINKY_BUFF_DAYS = 3
const NPC_VISIT_CHANCE = 0.12
const NPC_VISIT_MIN_AFFECTION = 21
const NPC_VISIT_IDS = ['npc_hexian', 'npc_doctor', 'npc_soldier', 'npc_baique', 'npc_jiangtang', 'npc_muqingrou', 'npc_kangyanbie', 'npc_yuejiahe', 'npc_fangziyou', 'npc_duanfangxun', 'npc_duanyan'] as const
const NPC_VISIT_EVENT_IDS: Record<string, string> = {
  npc_hexian: 'event_npc_visit_hexian',
  npc_doctor: 'event_npc_visit_doctor',
  npc_soldier: 'event_npc_visit_soldier',
  npc_baique: 'event_npc_visit_baique',
  npc_jiangtang: 'event_npc_visit_jiangtang',
  npc_muqingrou: 'event_npc_visit_muqingrou',
  npc_kangyanbie: 'event_npc_visit_kangyanbie',
  npc_yuejiahe: 'event_npc_visit_yuejiahe',
  npc_fangziyou: 'event_npc_visit_fangziyou',
  npc_duanfangxun: 'event_npc_visit_duanfangxun',
  npc_duanyan: 'event_npc_visit_duanyan'
}

function goToilet() {
  const hasPaper = getInventoryItemCount('daily_paper') >= 1
  addToiletLog(gameState.value.day, hasPaper)
  if (hasPaper) {
    removeInventoryItem('daily_paper', 1)
    const hit = Math.random() < TOILET_MERCHANT_CHANCE
    const eventId = hit ? 'event_toilet_meet_merchant' : 'event_toilet_normal'
    router.push({ path: '/event', query: { eventId } })
  } else {
    addBuff('stinky', STINKY_BUFF_DAYS)
    router.push({ path: '/event', query: { eventId: 'event_toilet_no_paper' } })
  }
}

const gardenPlots = computed(() => gameState.value.gardenPlots ?? [])

const ASSETS_BASE = typeof import.meta.env?.BASE_URL === 'string' ? import.meta.env.BASE_URL : '/'
const homeScreenBgStyle = { backgroundImage: `url(${ASSETS_BASE}assets/bg/home.jpg)` }
const showPlantModal = ref(false)
const currentPlotId = ref<string | null>(null)
const showCookModal = ref(false)
const cookResultMessage = ref('')
const showWineModal = ref(false)
const wineResultMessage = ref('')
const showPerfumeModal = ref(false)
const perfumeResultMessage = ref('')
const showMailModal = ref(false)
const selectedMail = ref<MailEntry | null>(null)
const plantMessage = ref('')
const plantMessageIsError = ref(false)

const harvestResultMessage = ref('')
const cookableRecipes = computed(() => getRecipes().filter(r => canCook(r.id)))
const brewableWineRecipes = computed(() => getWineRecipes().filter(r => canBrewWine(r.id)))
const craftablePerfumeRecipes = computed(() => getPerfumeRecipes().filter(r => canCraftPerfume(r.id)))
const sortedMailbox = computed(() => {
  const list = [...getMailbox()]
  list.sort((a, b) => b.sendDay - a.sendDay)
  return list
})
const unreadCount = computed(() => getMailbox().filter(m => !m.read).length)

function npcName(npcId: string): string {
  return npcNameMap.get(npcId) ?? npcId
}
function openMailbox() {
  selectedMail.value = null
  showMailModal.value = true
}
function closeMailbox() {
  showMailModal.value = false
  selectedMail.value = null
}
function claimAndClose(id: string) {
  claimMailReward(id)
  selectedMail.value = null
}
function markReadAndBack(id: string) {
  markMailRead(id)
  selectedMail.value = null
}

function recipeIngredientsText(recipe: Recipe): string {
  return recipe.ingredients
    .map(ing => `${itemNameMap.get(ing.itemId) ?? ing.itemId}×${ing.count}`)
    .join('、')
}

function openCookMenu() {
  cookResultMessage.value = ''
  showCookModal.value = true
}

function closeCookMenu() {
  showCookModal.value = false
  cookResultMessage.value = ''
}

function wineIngredientsText(recipe: WineRecipe): string {
  return recipe.ingredients
    .map(ing => `${itemNameMap.get(ing.itemId) ?? ing.itemId}×${ing.count}`)
    .join('、')
}

function openWineMenu() {
  wineResultMessage.value = ''
  showWineModal.value = true
}

function closeWineMenu() {
  showWineModal.value = false
  wineResultMessage.value = ''
}

function doBrewWine(recipe: WineRecipe) {
  const result = brewWine(recipe.id)
  if (result.success && result.outputItemId) {
    const name = itemNameMap.get(result.outputItemId) ?? result.outputItemId
    wineResultMessage.value = `获得了 ${name}`
  } else {
    wineResultMessage.value = '原料不足，无法酿酒。'
  }
}

function perfumeIngredientsText(recipe: PerfumeRecipe): string {
  return recipe.ingredients
    .map(ing => `${itemNameMap.get(ing.itemId) ?? ing.itemId}×${ing.count}`)
    .join('、')
}

function openPerfumeMenu() {
  perfumeResultMessage.value = ''
  showPerfumeModal.value = true
}

function closePerfumeMenu() {
  showPerfumeModal.value = false
  perfumeResultMessage.value = ''
}

function doCraftPerfume(recipe: PerfumeRecipe) {
  const result = craftPerfume(recipe.id)
  if (result.success && result.outputItemId) {
    const name = itemNameMap.get(result.outputItemId) ?? result.outputItemId
    perfumeResultMessage.value = `获得了 ${name}`
  } else {
    perfumeResultMessage.value = '原料不足，无法制作。'
  }
}

function doCook(recipe: Recipe) {
  const result = cook(recipe.id)
  if (result.success && result.dishItemId) {
    const name = itemNameMap.get(result.dishItemId) ?? result.dishItemId
    cookResultMessage.value = `获得了 ${name}`
  } else {
    cookResultMessage.value = '原料不足，无法制作。'
  }
}

function getSeedCount(seedId: string) {
  return getInventoryItemCount(seedId)
}

const seedTypeLabels: Record<string, string> = { flower: '花', vegetable: '菜', grain: '粮', fruit: '果' }
function seedTypeLabel(type: string): string {
  return seedTypeLabels[type] ?? type
}

function getLevel(buildingId: string) {
  return getBuildingLevel(buildingId)
}

/** 私宅当前等级每日产出文案，如「当前等级每日产出：木材×1」或「无」 */
function shelterDailyOutputText(def: BuildingDef): string {
  const level = getLevel(def.id)
  const out = (def as { dailyOutput?: { itemId: string; count: number }[] }).dailyOutput
  if (!out?.length) return '当前等级每日产出：无'
  const parts = out.map(({ itemId, count }) => {
    const name = itemNameMap.get(itemId) ?? itemId
    const total = count * level
    return `${name}×${total}`
  })
  return '当前等级每日产出：' + parts.join('、')
}

function canUpgrade(def: BuildingDef) {
  const cost = def.upgradeCost ?? []
  return cost.every(({ itemId, count }) => getInventoryItemCount(itemId) >= count)
}

function upgradeCostText(def: BuildingDef) {
  const cost = def.upgradeCost ?? []
  return cost.map(c => `${itemNameMap.get(c.itemId) ?? c.itemId}×${c.count}`).join('，') || '无'
}

function upgrade(def: BuildingDef) {
  if (!canUpgrade(def)) return
  const cost = def.upgradeCost ?? []
  for (const { itemId, count } of cost) {
    removeInventoryItem(itemId, count)
  }
  upgradeBuilding(def.id)
}

function isMature(plot: (typeof gardenPlots.value)[number]) {
  return isPlotMature(plot, gameState.value.day)
}

function progress(plot: (typeof gardenPlots.value)[number]) {
  return getPlotProgress(plot, gameState.value.day)
}

function seedInfo(plot: (typeof gardenPlots.value)[number]) {
  if (!plot.seedId) return null
  const def = seeds.find(s => s.id === plot.seedId)
  if (!def) return null
  return {
    id: def.id,
    name: def.name,
    yieldName: itemNameMap.get(def.yieldItemId) ?? def.yieldItemId
  }
}

function openPlantMenu(plotId: string) {
  currentPlotId.value = plotId
  plantMessage.value = ''
  plantMessageIsError.value = false
  showPlantModal.value = true
}

function closePlantMenu() {
  showPlantModal.value = false
  currentPlotId.value = null
  plantMessage.value = ''
}

function plantSeed(seedId: string) {
  if (!currentPlotId.value) return
  const count = getInventoryItemCount(seedId)
  if (count < 1) {
    plantMessage.value = '种子不足，请先向游商六爷购买种子。'
    plantMessageIsError.value = true
    return
  }
  const plots = gameState.value.gardenPlots ?? []
  const idx = plots.findIndex(p => p.id === currentPlotId.value)
  if (idx < 0) return
  removeInventoryItem(seedId, 1)
  const next = [...plots]
  next[idx] = {
    ...next[idx],
    seedId,
    plantedDay: gameState.value.day
  }
  setGameState({ ...getRawState(), gardenPlots: next })
  plantMessage.value = ''
  closePlantMenu()
}

/** 收获检定：根据 roll 结果得到 10～15 份作物 */
function harvestCountFromRoll(total: number): number {
  const bonus = Math.floor((total - 10) / 2)
  return 10 + Math.min(5, Math.max(0, bonus))
}

function harvest(plotId: string) {
  const plots = gameState.value.gardenPlots ?? []
  const idx = plots.findIndex(p => p.id === plotId)
  if (idx < 0) return
  const plot = plots[idx]
  if (!isMature(plot) || !plot.seedId) return
  const seedDef = seeds.find(s => s.id === plot.seedId)
  if (seedDef) {
    const rollResult = performRoll(gameState.value, 'perception', 10)
    const count = harvestCountFromRoll(rollResult.total)
    addInventoryItem(seedDef.yieldItemId, count)
    harvestResultMessage.value = `收获了 ${count} 个 ${itemNameMap.get(seedDef.yieldItemId) ?? seedDef.yieldItemId}（检定: ${rollResult.total}）`
    setTimeout(() => { harvestResultMessage.value = '' }, 4000)
  }
  const next = [...plots]
  next[idx] = { ...next[idx], seedId: undefined, plantedDay: undefined }
  setGameState({ ...getRawState(), gardenPlots: next })
}

onMounted(() => {
  const state = getRawState()
  if (state.day >= 0 && Math.random() < NPC_VISIT_CHANCE) {
    const known = state.knownNpcs ?? []
    const party = state.party ?? []
    const aff = state.npcAffection ?? {}
    const eligible = NPC_VISIT_IDS.filter(
      id => known.includes(id) && !party.includes(id) && (aff[id] ?? 0) >= NPC_VISIT_MIN_AFFECTION
    )
    if (eligible.length > 0) {
      const pick = eligible[Math.floor(Math.random() * eligible.length)]
      const eventId = NPC_VISIT_EVENT_IDS[pick]
      if (eventId) {
        router.replace({ path: '/event', query: { eventId } })
        return
      }
    }
  }
  const flags = getFlags()
  if (!flags.includes('flag_home_first_visit_done')) {
    window.location.hash = '#/event?eventId=event_home_first_toilet'
  }
})
</script>

<style scoped>
.home-screen {
  min-height: 100vh;
  position: relative;
  background-size: cover;
  background-position: center;
}
.home-screen .screen-bg-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  pointer-events: none;
  z-index: 0;
}
.home-screen-content {
  position: relative;
  z-index: 1;
  padding: 1rem;
  max-width: 520px;
  margin: 0 auto;
}
.screen-title { font-family: 'ZCOOL XiaoWei', serif; color: var(--jx3-gold); margin-bottom: 0.5rem; }
.hint { color: var(--jx3-text-dim); margin-bottom: 1rem; }
.buildings { display: flex; flex-direction: column; gap: 1rem; }
.building-card { padding: 1rem; }
.name { font-weight: 600; margin-bottom: 0.3rem; color: var(--jx3-text); }
.desc { font-size: 0.9rem; color: var(--jx3-text-dim); margin: 0 0 0.5rem; }
.upgrade { margin-top: 0.5rem; display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; }
.facility-actions { gap: 0.5rem; }
.facility-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-family: inherit;
  font-size: 0.9rem;
  padding: 0.5rem 0.85rem;
  border-radius: 6px;
  cursor: pointer;
  background: var(--jx3-bg-card);
  color: var(--jx3-text);
  border: 1px solid var(--jx3-border);
  border-left: 3px solid var(--jx3-gold-dim);
  transition: background 0.2s, border-color 0.2s, box-shadow 0.2s;
}
.facility-btn .jx3-icon { color: currentColor; flex-shrink: 0; }
.facility-btn:hover:not(:disabled) {
  background: rgba(20, 14, 28, 0.98);
  border-left-color: var(--jx3-gold);
  box-shadow: 0 0 10px var(--jx3-gold-dim);
}
.facility-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.home-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-family: inherit;
  font-size: 1rem;
  padding: 0.7rem 1rem;
  border-radius: 6px;
  cursor: pointer;
  background: var(--jx3-bg-card);
  color: var(--jx3-text);
  border: 1px solid var(--jx3-border);
  border-left: 3px solid var(--jx3-gold-dim);
  transition: background 0.2s, border-color 0.2s, box-shadow 0.2s;
}
.home-action-btn .jx3-icon { color: currentColor; flex-shrink: 0; }
.home-action-btn:hover {
  background: rgba(20, 14, 28, 0.98);
  border-left-color: var(--jx3-gold);
  box-shadow: 0 0 12px var(--jx3-gold-dim);
}
.jx3-btn.back-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  margin-top: 1.25rem;
  width: 100%;
  padding: 0.65rem 1rem;
  font-size: 1rem;
  border-left: 3px solid var(--jx3-border);
}
.jx3-btn.back-btn .jx3-icon { color: currentColor; }
.jx3-btn.back-btn:hover { border-left-color: var(--jx3-gold); }
.modal-close-btn { margin-top: 0.25rem; align-self: flex-start; }
.state-ref { position: absolute; left: -9999px; }

.garden { margin-top: 1.5rem; }
.plots { display: flex; flex-direction: column; gap: 0.75rem; }
.plot-card { padding: 0.75rem; }
.plot-name { font-weight: 600; margin-bottom: 0.25rem; color: var(--jx3-text); }
.plot-state { font-size: 0.9rem; margin-bottom: 0.4rem; }
.plot-state.empty { color: var(--jx3-text-dim); }
.plot-state.ready { color: var(--jx3-gold); }
.plot-state.growing { color: var(--jx3-text); }
.plot-actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
.harvest-result { font-size: 0.9rem; color: var(--jx3-gold); margin: 0.5rem 0 0; }
.garden-actions { margin-top: 0.75rem; display: flex; flex-direction: column; gap: 0.5rem; }
.garden-actions-row { display: flex; gap: 0.5rem; align-items: stretch; }
.garden-actions-row .home-action-btn { flex: 1 1 0; min-width: 0; justify-content: center; }

.modal {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  padding: 1rem;
  box-sizing: border-box;
}
.modal-content {
  padding: 1.25rem;
  max-width: 90%;
  max-height: 85vh;
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.modal-content--plant {
  background: var(--jx3-bg-card);
  width: 100%;
  max-width: 360px;
}
.modal-content h3 { font-family: 'ZCOOL XiaoWei', serif; color: var(--jx3-gold); margin: 0 0 0.5rem; }
.plant-message { font-size: 0.9rem; margin: 0; }
.plant-message.error { color: var(--jx3-red-bright); }
.seed-count { opacity: 0.85; margin-left: 0.25rem; }
.seed-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}
.seed-btn {
  font-size: 0.9rem;
  padding: 0.6rem 0.85rem;
  width: 100%;
  text-align: left;
  justify-content: flex-start;
  background: var(--jx3-bg-card);
  border: 1px solid var(--jx3-border);
  border-left: 3px solid var(--jx3-gold-dim);
  border-radius: 6px;
  color: var(--jx3-text);
  transition: background 0.2s, border-color 0.2s;
}
.seed-btn:hover:not(:disabled) {
  background: rgba(20, 14, 28, 0.98);
  border-left-color: var(--jx3-gold);
}
.seed-btn:not(:disabled) { cursor: pointer; }

.mail-badge {
  display: inline-block;
  min-width: 1.2em;
  padding: 0.1em 0.35em;
  margin-left: 0.25rem;
  font-size: 0.75rem;
  line-height: 1.2;
  background: var(--jx3-gold, #c9a227);
  color: #1a1a1a;
  border-radius: 999px;
}
.modal-content--mail { max-width: 400px; }
.mail-list { list-style: none; padding: 0; margin: 0 0 0.5rem; }
.mail-list-item {
  padding: 0.5rem 0.6rem;
  margin-bottom: 0.35rem;
  background: rgba(255,255,255,0.05);
  border-radius: 6px;
  cursor: pointer;
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 0.25rem 0.5rem;
  align-items: center;
}
.mail-list-item.unread { border-left: 3px solid var(--jx3-gold, #c9a227); }
.mail-sender { font-weight: 600; color: var(--jx3-gold); }
.mail-title { grid-column: 1 / -1; font-size: 0.95rem; }
.mail-meta { font-size: 0.8rem; color: var(--jx3-text-dim); }
.mail-reward-hint, .mail-unread { font-size: 0.8rem; color: var(--jx3-gold); }
.mail-detail { display: flex; flex-direction: column; gap: 0.5rem; }
.mail-detail-title { font-weight: 600; color: var(--jx3-text); margin: 0; }
.mail-detail-meta { font-size: 0.9rem; color: var(--jx3-text-dim); margin: 0; }
.mail-detail-body { white-space: pre-line; margin: 0 0 0.5rem; color: var(--jx3-text); }
.mail-detail-actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
</style>
