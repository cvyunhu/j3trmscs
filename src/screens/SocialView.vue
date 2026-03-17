<template>
  <div class="social-screen">
    <h1 class="screen-title">社交</h1>
    <p class="hint">与 NPC 交谈可提升好感度，解锁更多事件与队友。</p>
    <div class="npc-list">
      <div v-for="npc in npcs" :key="npc.id" class="npc-card jx3-panel">
        <div class="name">
          {{ isNpcKnown(npc.id) ? npc.name : '神秘人物' }}
          <span v-if="isInParty(npc.id)" class="tag-party">同行中</span>
        </div>
        <p class="desc">
          {{ isNpcKnown(npc.id) ? npc.description : '尚未结识。通过相关事件结识后解锁。' }}
        </p>
        <div class="affection">
          <template v-if="isNpcKnown(npc.id)">
            <span class="affection-heart">❤</span> 好感度: {{ getAffection(npc.id) }}（{{ getAffectionLevel(npc.id).label }}）
          </template>
          <template v-else>
            <span class="affection-heart">❤</span> 好感度: —（素不相识）
          </template>
        </div>
        <div v-if="isNpcKnown(npc.id) && npcStatsList(npc).length" class="npc-stats">
          <span v-for="entry in npcStatsList(npc)" :key="entry.key" class="stat-tag">
            {{ entry.label }} {{ entry.value }}
          </span>
        </div>
        <div class="card-actions">
          <button
            class="jx3-btn"
            :disabled="!isNpcKnown(npc.id)"
            @click="openNpcDetail(npc)"
          >
            属性
          </button>
          <button
            class="jx3-btn"
            :disabled="!isNpcKnown(npc.id) || isMerchant(npc.id)"
            @click="toggleParty(npc.id)"
          >
            {{ isInParty(npc.id) ? '解除同行' : '邀请同行' }}
          </button>
          <button
            class="jx3-btn"
            :disabled="!isNpcKnown(npc.id) || isMerchant(npc.id)"
            @click="talkTo(npc)"
          >
            交谈
          </button>
          <button
            v-if="npc.favoriteItemId"
            class="jx3-btn"
            :disabled="!isNpcKnown(npc.id)"
            @click="goGift(npc.id)"
          >
            送礼
          </button>
        </div>
      </div>
    </div>
    <button class="jx3-btn back" @click="$router.push('/daily')">返回</button>
    <div v-if="selectedNpc && isNpcKnown(selectedNpc.id)" class="modal" @click.self="selectedNpc = null">
      <div class="modal-content npc-detail jx3-panel">
        <h3>{{ selectedNpc.name }}</h3>
        <p class="desc">{{ selectedNpc.description }}</p>
        <div class="affection">
          <span class="affection-heart">❤</span> 好感度: {{ getAffection(selectedNpc.id) }}（{{ getAffectionLevel(selectedNpc.id).label }}）
        </div>
        <h4>判定属性</h4>
        <div class="stat-grid">
          <div v-for="key in statKeys" :key="key" class="stat-item">
            <span class="label">{{ ROLL_STAT_LABELS[key] }}</span>
            <span class="value">{{ getNpcStat(selectedNpc, key) }}</span>
          </div>
        </div>
        <button class="jx3-btn" @click="selectedNpc = null">关闭</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import type { NpcDef, RollStatKey } from '@/types'
import { ALL_ROLL_STAT_KEYS, ROLL_STAT_LABELS } from '@/types'
import npcsData from '@/../data/npcs.json'
import { isNpcKnown, removeFromParty, isInParty, incrementDailyEventsUsed } from '@/state/gameState'
import { getNpcAffection, getNpcAffectionLevel } from '@/systems/npc'

const router = useRouter()
const npcs = npcsData as NpcDef[]
const selectedNpc = ref<NpcDef | null>(null)
const statKeys = ALL_ROLL_STAT_KEYS

const MERCHANT_ID = 'npc_merchant'

function isMerchant(npcId: string): boolean {
  return npcId === MERCHANT_ID
}

function getAffection(npcId: string) {
  return getNpcAffection(npcId)
}

function getAffectionLevel(npcId: string) {
  return getNpcAffectionLevel(getNpcAffection(npcId))
}

function getNpcStat(npc: NpcDef, key: RollStatKey): number {
  return npc.rollBonus?.[key] ?? 0
}

function npcStatsList(npc: NpcDef): { key: string; label: string; value: number }[] {
  const bonus = npc.rollBonus ?? {}
  return statKeys
    .filter(k => (bonus[k] ?? 0) !== 0)
    .map(k => ({ key: k, label: ROLL_STAT_LABELS[k], value: bonus[k] ?? 0 }))
}

function openNpcDetail(npc: NpcDef) {
  if (!isNpcKnown(npc.id)) return
  selectedNpc.value = npc
}

function goGift(npcId: string) {
  if (!isNpcKnown(npcId)) return
  router.push({ path: '/event', query: { eventId: 'event_gift', npcId } })
}

function toggleParty(npcId: string) {
  if (!isNpcKnown(npcId)) return
  if (isInParty(npcId)) {
    removeFromParty(npcId)
  } else {
    router.push({ name: 'EventView', query: { eventId: 'event_invite_party', npcId } })
  }
}

function talkTo(npc: NpcDef) {
  if (!isNpcKnown(npc.id)) return
  if (isMerchant(npc.id)) return
  incrementDailyEventsUsed()
  const firstEventId = npc.eventIds?.[0] ?? 'event_meet_merchant'
  router.push({ name: 'EventView', query: { eventId: firstEventId, source: 'social' } })
}
</script>

<style scoped>
.social-screen { min-height: 100vh; padding: 1rem; max-width: 520px; margin: 0 auto; }
.screen-title { font-family: 'ZCOOL XiaoWei', serif; color: var(--jx3-gold); margin-bottom: 0.5rem; }
.hint { color: var(--jx3-text-dim); margin-bottom: 1rem; }
.npc-list { display: flex; flex-direction: column; gap: 1rem; }
.npc-card { padding: 1rem; }
.name { font-weight: 600; margin-bottom: 0.3rem; display: flex; align-items: center; gap: 0.5rem; color: var(--jx3-text); }
.tag-party { font-size: 0.75rem; padding: 0.1rem 0.4rem; border-radius: 999px; background: var(--jx3-gold-dim); color: var(--jx3-gold); }
.desc { font-size: 0.9rem; color: var(--jx3-text-dim); margin: 0 0 0.5rem; }
.affection { font-size: 0.9rem; margin-bottom: 0.5rem; color: var(--jx3-text); }
.affection-heart { color: var(--jx3-red-bright); margin-right: 0.2rem; }
.npc-stats { display: flex; flex-wrap: wrap; gap: 0.35rem; margin-bottom: 0.5rem; font-size: 0.85rem; }
.stat-tag { background: var(--jx3-gold-dim); padding: 0.2rem 0.5rem; border-radius: 4px; color: var(--jx3-text); }
.card-actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
.jx3-btn.back { margin-top: 1rem; width: 100%; }
.modal {
  position: fixed; inset: 0;
  background: rgba(0, 0, 0, 0.75);
  display: flex; align-items: center; justify-content: center;
  z-index: 100;
}
.modal-content.npc-detail {
  padding: 1.25rem;
  max-width: 90%;
  max-height: 85vh;
  overflow: auto;
}
.modal-content h3 { font-family: 'ZCOOL XiaoWei', serif; color: var(--jx3-gold); margin: 0 0 0.5rem; }
.modal-content h4 { font-size: 0.95rem; color: var(--jx3-gold); margin: 0.75rem 0 0.5rem; }
.modal-content .stat-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.35rem;
  margin-bottom: 1rem;
}
.modal-content .stat-item {
  display: flex;
  justify-content: space-between;
  padding: 0.3rem 0.5rem;
  background: rgba(0, 0, 0, 0.25);
  border-radius: 6px;
  font-size: 0.9rem;
  color: var(--jx3-text);
}
.modal-content .stat-item .value { font-weight: 600; color: var(--jx3-gold); }
</style>
