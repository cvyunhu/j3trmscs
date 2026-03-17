<template>
  <div class="attrs-screen">
    <h1 class="screen-title">人物属性</h1>
    <div class="profile-section jx3-panel">
      <div class="row"><span class="label">姓名</span><span>{{ gameState.profile.name }}</span></div>
      <div class="row">
        <span class="label">体型</span>
        <span>{{ bodyTypeName }}</span>
      </div>
      <div class="row">
        <span class="label">门派</span>
        <span>{{ factionName }}</span>
      </div>
    </div>
    <div class="section jx3-panel cultivation-section">
      <h2 class="jx3-heading">修为境界</h2>
      <div class="cultivation-info">
        <span class="cultivation-level">{{ cultivationLevelName }}</span>
        <span class="cultivation-lv-num">Lv.{{ cultivationLevel }}</span>
      </div>
      <div class="exp-bar-wrap">
        <div class="exp-bar-bg">
          <div class="exp-bar-fill" :style="{ width: expBarPercent + '%' }"></div>
        </div>
        <span class="exp-bar-text">{{ cultivationExp }} / {{ nextLevelExp }}</span>
      </div>
    </div>
    <div class="section jx3-panel">
      <h2 class="jx3-heading">养成属性</h2>
      <div class="stat-grid">
        <div class="stat-item"><span class="label">体力</span><span>{{ gameState.attributes.energy }}</span></div>
        <div class="stat-item"><span class="label">心情</span><span>{{ gameState.attributes.mood }}</span></div>
        <div class="stat-item"><span class="label">饥饿</span><span>{{ gameState.attributes.hunger }}</span></div>
        <div class="stat-item"><span class="label">生命</span><span>{{ gameState.attributes.health }}</span></div>
        <div class="stat-item"><span class="label">道德</span><span>{{ gameState.attributes.morality ?? 50 }}</span></div>
      </div>
    </div>
    <div class="section jx3-panel">
      <h2 class="jx3-heading">判定属性</h2>
      <p class="hint">参与事件 roll 点判定，由体型与门派决定初始值，事件选项可增减。</p>
      <div class="stat-grid stats">
        <div v-for="key in statKeys" :key="key" class="stat-item">
          <span class="label">{{ ROLL_STAT_LABELS[key] }}</span>
          <span class="value">{{ displayStats[key] ?? 0 }}</span>
        </div>
      </div>
    </div>
    <div class="section jx3-panel">
      <h2 class="jx3-heading">被动技能</h2>
      <div class="passive-skill-list">
        <div class="passive-skill">
          <div class="passive-skill-name">体型 · {{ bodyTypeName }}</div>
          <p class="passive-skill-desc">{{ bodyTypePassiveDesc }}</p>
        </div>
        <div v-if="passiveSkillName" class="passive-skill">
          <div class="passive-skill-name">门派心法 · {{ passiveSkillName }}</div>
          <p class="passive-skill-desc">{{ passiveSkillDesc }}</p>
        </div>
      </div>
      <p v-if="!passiveSkillName && bodyTypeName === '—'" class="hint">未选择体型与门派，无被动加成。</p>
    </div>
    <div class="section jx3-panel">
      <h2 class="jx3-heading">状态 / Buff</h2>
      <p v-if="activeBuffs.length === 0" class="hint">当前无生效的增益或减益。</p>
      <div v-else class="buff-list">
        <div v-for="(b, i) in activeBuffs" :key="i" class="buff-item">
          <span class="label">{{ getBuffDisplayName(b.effectTag) }}</span>
          <span class="value">剩余 {{ buffRemainDays(b) }} 天</span>
        </div>
      </div>
    </div>
    <button class="jx3-btn back" @click="$router.push('/daily')">返回</button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { gameState, getStats, getActiveBuffs, getCultivationLevel, getCultivationExp, getCultivationLevelDef, getNextCultivationLevelDef } from '@/state/gameState'
import { getBuffDisplayName } from '@/constants/buffs'
import { ALL_ROLL_STAT_KEYS, ROLL_STAT_LABELS } from '@/types'
import bodyTypesData from '@/../data/bodyTypes.json'
import factionsData from '@/../data/factions.json'

const bodyTypes = bodyTypesData as { id: string; name: string; description?: string; rollBonus?: Record<string, number> }[]
const factions = factionsData as { id: string; name: string; rollBonus?: Record<string, number> }[]

/** 各门派特色技能名（剑三心法/套路），用于被动技能栏展示 */
const FACTION_PASSIVE_SKILL_NAMES: Record<string, string> = {
  tiance: '傲血战意',
  chunyang: '紫霞功',
  wanhua: '离经易道',
  qixiu: '云裳心经',
  cangjian: '问水诀',
  shaolin: '易筋经',
  wudu: '毒经',
  tangmen: '惊羽诀',
  mingjiao: '焚影圣诀',
  gaibang: '笑尘诀',
  cangyun: '分山劲',
  changge: '莫问',
  badao: '北傲诀',
  penglai: '凌海诀',
  lingxuege: '隐龙诀',
  yantianzong: '太玄经',
  beitianyaozong: '灵素',
  daozong: '孤锋诀',
  wanlingshanzhuang: '山海心诀',
  duanshi: '周天功'
}

const bodyTypeName = computed(() => {
  const id = gameState.value.profile.bodyTypeId
  return (bodyTypes.find(b => b.id === id)?.name ?? id) || '—'
})

const bodyTypeDef = computed(() => {
  const id = gameState.value.profile.bodyTypeId
  return bodyTypes.find(b => b.id === id)
})

/** 体型被动说明：描述 + 判定加成 */
const bodyTypePassiveDesc = computed(() => {
  const def = bodyTypeDef.value
  if (!def) return '—'
  const bonus = def.rollBonus ?? {}
  const parts = (ALL_ROLL_STAT_KEYS as readonly string[])
    .filter(k => bonus[k] != null && bonus[k] !== 0)
    .map(k => `${ROLL_STAT_LABELS[k as keyof typeof ROLL_STAT_LABELS]}${(bonus[k] as number) > 0 ? '+' : ''}${bonus[k]}`)
  const bonusText = parts.length ? `判定加成：${parts.join('、')}` : ''
  const desc = def.description?.trim() ?? ''
  return desc ? (bonusText ? `${desc} ${bonusText}` : desc) : bonusText || '—'
})

const factionName = computed(() => {
  const id = gameState.value.profile.factionId
  return (factions.find(f => f.id === id)?.name ?? id) || '—'
})

const factionRollBonus = computed(() => {
  const id = gameState.value.profile.factionId
  return factions.find(f => f.id === id)?.rollBonus ?? {}
})

const passiveSkillName = computed(() => {
  const id = gameState.value.profile.factionId
  return FACTION_PASSIVE_SKILL_NAMES[id] ?? (factionName.value !== '—' ? factionName.value : '')
})

const passiveSkillDesc = computed(() => {
  const bonus = factionRollBonus.value
  const parts = (ALL_ROLL_STAT_KEYS as readonly string[])
    .filter(k => bonus[k] != null && bonus[k] !== 0)
    .map(k => `${ROLL_STAT_LABELS[k as keyof typeof ROLL_STAT_LABELS]}${(bonus[k] as number) > 0 ? '+' : ''}${bonus[k]}`)
  return parts.length ? parts.join('、') : '无'
})

const cultivationLevel = computed(() => { void gameState.value; return getCultivationLevel() })
const cultivationExp = computed(() => { void gameState.value; return getCultivationExp() })
const cultivationLevelName = computed(() => { void gameState.value; return getCultivationLevelDef().name })
const nextLevelExp = computed(() => {
  void gameState.value
  const next = getNextCultivationLevelDef()
  return next ? next.expRequired : getCultivationLevelDef().expRequired
})
const expBarPercent = computed(() => {
  const cur = cultivationExp.value
  const next = getNextCultivationLevelDef()
  if (!next) return 100
  const prev = getCultivationLevelDef().expRequired
  const range = next.expRequired - prev
  if (range <= 0) return 100
  return Math.min(100, Math.round(((cur - prev) / range) * 100))
})

const statKeys = ALL_ROLL_STAT_KEYS
const displayStats = computed(() => {
  void gameState.value
  return getStats()
})

const activeBuffs = computed(() => {
  void gameState.value
  return getActiveBuffs()
})

function buffRemainDays(b: { untilDay: number }) {
  const day = gameState.value.day
  return Math.max(0, b.untilDay - day)
}
</script>

<style scoped>
.attrs-screen {
  min-height: 100vh;
  padding: 1rem;
  max-width: 520px;
  margin: 0 auto;
}
.screen-title {
  font-family: 'ZCOOL XiaoWei', serif;
  color: var(--jx3-gold);
  margin-bottom: 1rem;
}
.profile-section,
.section {
  padding: 1rem;
  margin-bottom: 1rem;
}
.row {
  display: flex;
  justify-content: space-between;
  padding: 0.25rem 0;
  color: var(--jx3-text);
}
.label { color: var(--jx3-text-dim); margin-right: 0.5rem; }
.hint { font-size: 0.85rem; color: var(--jx3-text-dim); margin: 0 0 0.5rem; }
.stat-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.5rem;
}
.stat-grid.stats {
  grid-template-columns: repeat(3, 1fr);
}
.stat-item {
  display: flex;
  justify-content: space-between;
  padding: 0.35rem 0.5rem;
  background: rgba(0, 0, 0, 0.25);
  border-radius: 6px;
  color: var(--jx3-text);
}
.stat-item .value { font-weight: 600; color: var(--jx3-gold); }
.passive-skill-list { display: flex; flex-direction: column; gap: 1rem; }
.passive-skill { padding: 0.25rem 0; }
.passive-skill-name { font-weight: 600; color: var(--jx3-gold); margin-bottom: 0.35rem; }
.passive-skill-desc { font-size: 0.9rem; color: var(--jx3-text); margin: 0; }
.buff-list { display: flex; flex-direction: column; gap: 0.35rem; }
.buff-item {
  display: flex;
  justify-content: space-between;
  padding: 0.35rem 0.5rem;
  background: rgba(0, 0, 0, 0.25);
  border-radius: 6px;
  color: var(--jx3-text);
}
.buff-item .value { font-size: 0.9rem; color: var(--jx3-text-dim); }
.jx3-btn.back { margin-top: 1rem; width: 100%; }
.cultivation-section { text-align: center; }
.cultivation-info { display: flex; justify-content: center; align-items: baseline; gap: 0.5rem; margin-bottom: 0.5rem; }
.cultivation-level { font-size: 1.2rem; font-weight: 700; color: var(--jx3-gold); font-family: 'ZCOOL XiaoWei', serif; }
.cultivation-lv-num { font-size: 0.85rem; color: var(--jx3-text-dim); }
.exp-bar-wrap { position: relative; }
.exp-bar-bg { height: 14px; background: rgba(0,0,0,0.35); border-radius: 7px; overflow: hidden; }
.exp-bar-fill { height: 100%; background: linear-gradient(90deg, #c8943e 0%, #f0d06e 100%); border-radius: 7px; transition: width 0.4s ease; }
.exp-bar-text { position: absolute; top: 0; left: 0; right: 0; text-align: center; font-size: 0.7rem; line-height: 14px; color: var(--jx3-text); }
</style>
