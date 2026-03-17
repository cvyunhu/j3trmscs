<template>
  <div class="daily-screen screen-bg" :style="dailyScreenBgStyle">
    <div class="screen-bg-overlay" aria-hidden="true"></div>
    <div class="daily-screen-content">
    <header class="daily-header jx3-panel">
      <div class="header-left">
        <div class="day-label">{{ dayLabel }}</div>
        <div class="profile-name">{{ gameState.profile.name }}</div>
      </div>
      <div class="header-divider"></div>
      <div class="header-right">
        <span class="stat"><Jx3Icons name="energy" :size="18" /> 体力 {{ gameState.attributes.energy }}</span>
        <span class="stat"><Jx3Icons name="mood" :size="18" /> 心情 {{ gameState.attributes.mood }}</span>
        <span class="stat"><Jx3Icons name="gold" :size="18" /> 金 {{ formatGold(gameState.gold) }}</span>
        <span class="stat"><Jx3Icons name="yuan" :size="18" /> 钱 {{ gameState.yuan }}</span>
      </div>
    </header>
    <nav class="actions">
      <button
        class="action-btn"
        :disabled="dailyEventsRemaining <= 0"
        @click="goToDailyAction"
      >
        <Jx3Icons name="action" :size="20" />
        {{ dailyEventsRemaining <= 0 ? '今日行动已结束' : `今日行动 (${dailyEventsRemaining}/${DAILY_EVENT_QUOTA})` }}
      </button>
      <button
        class="action-btn"
        @click="goToNextDay"
      >
        <Jx3Icons name="action" :size="20" /> 结束今天
      </button>
      <button class="action-btn" @click="$router.push('/home')"><Jx3Icons name="home" :size="20" /> 家园</button>
      <button class="action-btn" @click="$router.push('/social')"><Jx3Icons name="social" :size="20" /> 社交</button>
      <button class="action-btn" @click="$router.push('/inventory')"><Jx3Icons name="bag" :size="20" /> 背包</button>
      <button class="action-btn" @click="$router.push('/attributes')"><Jx3Icons name="attributes" :size="20" /> 人物属性</button>
      <button class="action-btn" @click="$router.push('/achievements')"><Jx3Icons name="achievement" :size="20" /> 成就</button>
      <div class="actions-divider"></div>
      <button class="action-btn action-btn-secondary" @click="openSave"><Jx3Icons name="save" :size="20" /> 存档</button>
      <button class="action-btn action-btn-secondary" @click="openLoad"><Jx3Icons name="save" :size="20" /> 读档</button>
      <button class="action-btn action-btn-secondary" @click="showVolumeSettings = true"><Jx3Icons name="musicOn" :size="20" /> 音量设置</button>
    </nav>
    <div v-if="showSaveModal" class="modal" @click.self="showSaveModal = false">
      <div class="modal-content jx3-panel">
        <h3 class="modal-title">选择存档位</h3>
        <button v-for="i in 3" :key="i" class="jx3-btn" @click="saveSlot(i - 1)">存档 {{ i }}</button>
        <button class="jx3-btn" @click="showSaveModal = false">取消</button>
      </div>
    </div>
    <div v-if="showLoadModal" class="modal" @click.self="showLoadModal = false">
      <div class="modal-content load-slots jx3-panel">
        <h3 class="modal-title">选择存档位</h3>
        <button
          v-for="i in slotCount"
          :key="i"
          class="jx3-btn slot"
          :disabled="!hasSave(i - 1)"
          @click="loadSlot(i - 1)"
        >
          存档 {{ i }} {{ hasSave(i - 1) ? '有' : '空' }}
        </button>
        <button class="jx3-btn" @click="showLoadModal = false">取消</button>
      </div>
    </div>
    <VolumeSettingsModal v-model="showVolumeSettings" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { gameState, getDailyEventsRemaining, DAILY_EVENT_QUOTA } from '@/state/gameState'
import { saveToSlot, loadFromSlot, hasSaveInSlot, getSlotCount } from '@/systems/save'
import Jx3Icons from '@/components/Jx3Icons.vue'
import VolumeSettingsModal from '@/components/VolumeSettingsModal.vue'

const showSaveModal = ref(false)
const showVolumeSettings = ref(false)
const showLoadModal = ref(false)
const slotCount = getSlotCount()
const ASSETS_BASE = typeof import.meta.env?.BASE_URL === 'string' ? import.meta.env.BASE_URL : '/'
const dailyScreenBgStyle = computed(() => {
  const pre = gameState.value.day < 0
  const file = pre ? 'daily-pre.jpg' : 'daily.jpg'
  return { backgroundImage: `url(${ASSETS_BASE}assets/bg/${file})` }
})

const dayLabel = computed(() => {
  const d = gameState.value.day
  if (d < 0) return `末世前第${-d}天`
  if (d === 0) return '末世降临日'
  return `末世后第${d}天`
})

const dailyEventsRemaining = computed(() => getDailyEventsRemaining())

function goToEvent(eventId: string) {
  window.location.hash = `#/event?eventId=${eventId}`
}

function goToDailyAction() {
  window.location.hash = `#/event?eventId=event_daily_entry&source=daily`
}

function goToNextDay() {
  window.location.hash = '#/event?eventId=event_advance_day'
}

function openSave() {
  showSaveModal.value = true
}

function openLoad() {
  showLoadModal.value = true
}

function hasSave(slot: number) {
  return hasSaveInSlot(slot)
}

function loadSlot(slot: number) {
  const state = loadFromSlot(slot)
  if (state) {
    showLoadModal.value = false
  }
}

function saveSlot(slot: number) {
  saveToSlot(slot)
  showSaveModal.value = false
}

function formatGold(g: number): string {
  if (g >= 10000) {
    const brick = Math.floor(g / 10000)
    const rest = g % 10000
    return rest > 0 ? `${brick}砖${rest}金` : `${brick}砖`
  }
  return `${g}金`
}
</script>

<style scoped>
.daily-screen {
  min-height: 100vh;
  position: relative;
  background-size: cover;
  background-position: center;
}
.screen-bg-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  pointer-events: none;
  z-index: 0;
}
.daily-screen-content {
  position: relative;
  z-index: 1;
  padding: 1rem;
  max-width: 520px;
  margin: 0 auto;
}
.daily-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1.5rem;
  padding: 0.75rem 1rem;
}
.header-left {
  flex: 0 0 auto;
}
.day-label {
  font-family: 'ZCOOL XiaoWei', serif;
  font-size: 1.1rem;
  color: var(--jx3-gold);
}
.profile-name {
  font-size: 0.9rem;
  color: var(--jx3-text-dim);
  margin-top: 0.2rem;
}
.header-divider {
  width: 1px;
  align-self: stretch;
  background: linear-gradient(180deg, transparent, var(--jx3-border), transparent);
}
.header-right {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  justify-content: flex-end;
  font-size: 0.85rem;
  color: var(--jx3-text);
}
.header-right .stat { opacity: 0.9; display: inline-flex; align-items: center; gap: 0.35rem; }
.action-btn { gap: 0.5rem; }
.action-btn .jx3-icon { color: currentColor; }
.actions {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.action-btn {
  display: flex;
  align-items: center;
  padding: 0.75rem 1rem;
  font-size: 1rem;
  font-family: inherit;
  background: var(--jx3-bg-card);
  border: 1px solid var(--jx3-border);
  border-radius: 6px;
  color: var(--jx3-text);
  cursor: pointer;
  transition: background 0.2s, border-color 0.2s, box-shadow 0.2s;
  border-left: 3px solid var(--jx3-gold-dim);
}
.action-btn:hover {
  background: rgba(20, 14, 28, 0.98);
  border-left-color: var(--jx3-gold);
  box-shadow: 0 0 12px var(--jx3-gold-dim);
}
.action-btn-primary {
  background: linear-gradient(90deg, rgba(201, 162, 39, 0.25) 0%, var(--jx3-bg-card) 100%);
  border-left-color: var(--jx3-gold);
  color: var(--jx3-gold-bright);
  font-weight: 600;
}
.action-btn-primary:hover {
  background: linear-gradient(90deg, rgba(201, 162, 39, 0.35) 0%, rgba(20, 14, 28, 0.98) 100%);
  box-shadow: 0 0 16px var(--jx3-gold-dim);
}
.action-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.action-btn:disabled:hover {
  background: inherit;
  box-shadow: none;
}
.action-btn-secondary {
  border-left-color: var(--jx3-border-inner);
  color: var(--jx3-text-dim);
}
.actions-divider {
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--jx3-border), transparent);
  margin: 0.25rem 0;
}
.modal {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.75);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}
.modal-content {
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.modal-title {
  font-family: 'ZCOOL XiaoWei', serif;
  color: var(--jx3-gold);
  margin: 0 0 0.5rem;
}
</style>
