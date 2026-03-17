<template>
  <div class="fishing-screen screen-bg" :style="fishingScreenBgStyle">
    <div class="screen-bg-overlay" aria-hidden="true"></div>
    <div class="fishing-screen-content">
    <div v-if="fishingIllustrationUrl" class="fishing-illustration">
      <img :src="fishingIllustrationUrl" alt="" class="fishing-illustration-img" />
    </div>
    <h1 class="screen-title">家园钓鱼</h1>
    <p class="hint">
      避难所后边的那湾积水里，六爷卖来的鱼苗已经养了几天。挂上鱼饵，也许能钓到点什么。
    </p>

    <div class="pond-state jx3-panel">
      <div>当前天数：{{ gameState.day }}</div>
      <div v-if="!pond.hasFish">鱼塘里暂时没有成鱼，可以先投放鱼苗。</div>
      <div v-else-if="!ready">
        鱼苗还在长（已养 {{ grownDays }} 天，至少需要 2 天才能钓）。
      </div>
      <div v-else>鱼应该已经长大，可以试试钓鱼。</div>
    </div>

    <div class="actions">
      <button class="jx3-btn" data-sound="splash" :disabled="!canStock" @click="stock">
        投放鱼苗（消耗 1 袋鱼苗）
      </button>
      <button class="jx3-btn" data-sound="splash" :disabled="!canFish" @click="fish">
        挂上鱼饵试试运气（消耗 1 份鱼饵）
      </button>
      <button class="jx3-btn action-secondary" @click="$router.push('/home')">
        返回家园
      </button>
    </div>

    <div v-if="message" class="log">
      {{ message }}
    </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

const ASSETS_BASE = typeof import.meta.env?.BASE_URL === 'string' ? import.meta.env.BASE_URL : '/'
const fishingScreenBgStyle = { backgroundImage: `url(${ASSETS_BASE}assets/bg/fishing.jpg)` }
const fishingIllustrationUrl = `${ASSETS_BASE}assets/events/fishing.jpg`
import { gameState, getInventoryItemCount, removeInventoryItem, addInventoryItem, getHomePond, stockHomePond, canFishFromPond, clearPondFish } from '@/state/gameState'
import { performRoll } from '@/systems/roll'

const BaitId = 'bait_basic'
const FryId = 'fish_fry'
const FishMeatId = 'fish_meat'
const ChestId = 'home_chest'

const message = ref('')

const pond = computed(() => getHomePond())
const ready = computed(() => canFishFromPond())
const grownDays = computed(() => {
  const p = pond.value
  if (p.plantedDay == null) return 0
  return gameState.value.day - p.plantedDay
})

const canStock = computed(() => getInventoryItemCount(FryId) > 0)
const canFish = computed(() => ready.value && getInventoryItemCount(BaitId) > 0)

function stock() {
  if (!canStock.value) {
    message.value = '没有鱼苗可投放。可以去找六爷买一袋。'
    return
  }
  removeInventoryItem(FryId, 1)
  stockHomePond()
  message.value = '你把一袋鱼苗倒进水里，水面泛起一阵细碎的涟漪。'
}

function fish() {
  if (!canFish.value) {
    if (!ready.value) {
      message.value = '鱼苗还没长大，再等等。'
    } else if (getInventoryItemCount(BaitId) <= 0) {
      message.value = '没有鱼饵了，可以去六爷那儿买一点。'
    }
    return
  }
  removeInventoryItem(BaitId, 1)

  // 收获由检定决定：10～15 份鱼肉（与种植一致）
  const rollResult = performRoll(gameState.value, 'perception', 10)
  const bonus = Math.floor((rollResult.total - 10) / 2)
  const fishCount = 10 + Math.min(5, Math.max(0, bonus))
  addInventoryItem(FishMeatId, fishCount)

  // 10% 概率钓到家园箱子
  const gotChest = Math.random() < 0.1
  if (gotChest) {
    addInventoryItem(ChestId, 1)
  }

  // 本轮钓完后鱼塘清空（需要重新投放鱼苗）
  clearPondFish()

  message.value = gotChest
    ? `检定 ${rollResult.total}，钓上来 ${fishCount} 条鱼，还顺手勾上一个旧木箱。`
    : `检定 ${rollResult.total}，钓上来 ${fishCount} 条鱼。`
}
</script>

<style scoped>
.fishing-screen {
  min-height: 100vh;
  position: relative;
  background-size: cover;
  background-position: center;
}
.screen-bg-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  pointer-events: none;
  z-index: 0;
}
.fishing-screen-content {
  position: relative;
  z-index: 1;
  padding: 1rem;
  max-width: 520px;
  margin: 0 auto;
}
.fishing-illustration {
  width: 100%;
  height: 200px;
  margin-bottom: 0.75rem;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid var(--jx3-border);
  background: var(--jx3-bg-mid);
}
.fishing-illustration-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.screen-title { font-family: 'ZCOOL XiaoWei', serif; color: var(--jx3-gold); margin-bottom: 0.5rem; }
.hint { color: var(--jx3-text-dim); margin-bottom: 1rem; }
.pond-state {
  padding: 0.75rem;
  font-size: 0.9rem;
  margin-bottom: 1rem;
  color: var(--jx3-text);
}
.actions {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 1rem;
}
.jx3-btn.action-secondary { color: var(--jx3-text-dim); }
.log { font-size: 0.9rem; color: var(--jx3-text-dim); }
</style>

