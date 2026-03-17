<template>
  <div class="achievements-screen">
    <h1 class="screen-title">成就</h1>
    <div class="state-ref">{{ gameState.unlockedAchievements.length }}</div>
    <div class="achievement-list">
      <div
        v-for="ach in achievements"
        :key="ach.id"
        class="achievement-card jx3-panel"
        :class="{ unlocked: isUnlocked(ach.id) }"
      >
        <div class="name">{{ ach.name }}</div>
        <p class="desc">{{ ach.description }}</p>
        <span v-if="isUnlocked(ach.id)" class="badge">✦ 已达成</span>
      </div>
    </div>
    <button class="jx3-btn back" @click="$router.push('/daily')">返回</button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { gameState } from '@/state/gameState'
import achievementsData from '@/../data/achievements.json'
import type { AchievementDef } from '@/types'

const achievements = achievementsData as AchievementDef[]

function isUnlocked(id: string) {
  return gameState.value.unlockedAchievements.includes(id)
}
</script>

<style scoped>
.achievements-screen { min-height: 100vh; padding: 1rem; max-width: 520px; margin: 0 auto; }
.screen-title { font-family: 'ZCOOL XiaoWei', serif; color: var(--jx3-gold); margin-bottom: 1rem; }
.state-ref { position: absolute; left: -9999px; }
.achievement-list { display: flex; flex-direction: column; gap: 0.75rem; margin-bottom: 1rem; }
.achievement-card {
  padding: 1rem;
  opacity: 0.6;
}
.achievement-card.unlocked { opacity: 1; border-color: var(--jx3-gold); box-shadow: 0 0 12px var(--jx3-gold-dim); }
.name { font-weight: 600; margin-bottom: 0.3rem; color: var(--jx3-text); }
.desc { font-size: 0.9rem; color: var(--jx3-text-dim); margin: 0; }
.badge { font-size: 0.8rem; color: var(--jx3-gold); margin-left: 0.5rem; }
.jx3-btn.back { width: 100%; }
</style>
