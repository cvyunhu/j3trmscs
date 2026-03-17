<template>
  <div class="title-screen">
    <header class="title-header">
      <div class="title-frame">
        <svg class="title-frame-svg" viewBox="0 0 360 100" preserveAspectRatio="none">
          <defs>
            <linearGradient id="titleFrameGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="var(--jx3-gold)" stop-opacity="0.15" />
              <stop offset="100%" stop-color="var(--jx3-gold)" stop-opacity="0.02" />
            </linearGradient>
          </defs>
          <rect x="16" y="4" width="328" height="92" rx="8" ry="8" fill="url(#titleFrameGrad)" stroke="currentColor" stroke-width="1.2" opacity="0.6" />
          <path d="M4 20 L4 4 L20 4" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.7" />
          <polygon points="12,10 14,12 12,14 10,12" fill="currentColor" opacity="0.8" />
          <path d="M340 4 L356 4 L356 20" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.7" />
          <polygon points="348,10 350,12 348,14 346,12" fill="currentColor" opacity="0.8" />
          <path d="M4 80 L4 96 L20 96" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.7" />
          <polygon points="10,88 12,90 10,92 8,90" fill="currentColor" opacity="0.8" />
          <path d="M340 96 L356 96 L356 80" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.7" />
          <polygon points="348,86 350,88 348,90 346,88" fill="currentColor" opacity="0.8" />
        </svg>
        <div class="title-frame-inner">
          <div class="title-ornament">
            <svg width="100%" height="12" viewBox="0 0 320 12" class="ornament-svg">
              <line x1="0" y1="6" x2="120" y2="6" stroke="currentColor" stroke-width="0.8" opacity="0.6" />
              <polygon points="160,1 167,6 160,11 153,6" fill="currentColor" opacity="0.9" />
              <line x1="200" y1="6" x2="320" y2="6" stroke="currentColor" stroke-width="0.8" opacity="0.6" />
            </svg>
          </div>
          <h1 class="title-main">剑网三·末世重生</h1>
          <div class="subtitle-wrap">
            <span class="subtitle-line"></span>
            <span class="subtitle">末世前三天重生，觉醒剑网三系统。</span>
            <span class="subtitle-line"></span>
          </div>
          <div class="title-ornament">
            <svg width="100%" height="12" viewBox="0 0 320 12" class="ornament-svg">
              <line x1="0" y1="6" x2="120" y2="6" stroke="currentColor" stroke-width="0.8" opacity="0.6" />
              <polygon points="160,1 167,6 160,11 153,6" fill="currentColor" opacity="0.9" />
              <line x1="200" y1="6" x2="320" y2="6" stroke="currentColor" stroke-width="0.8" opacity="0.6" />
            </svg>
          </div>
        </div>
      </div>
    </header>
    <nav class="menu">
      <button class="jx3-btn-primary menu-btn" @click="onNewGame">新游戏</button>
      <button class="jx3-btn menu-btn" @click="showLoad = true">读档</button>
      <button class="jx3-btn menu-btn" @click="showVolumeSettings = true">音量设置</button>
    </nav>
    <p class="title-credit">YHX制作 仅供学习交流，请勿商用</p>
    <div v-if="showLoad" class="modal" @click.self="showLoad = false">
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
        <button class="jx3-btn" @click="showLoad = false">取消</button>
      </div>
    </div>
    <VolumeSettingsModal v-model="showVolumeSettings" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { hasSaveInSlot, loadFromSlot, getSlotCount } from '@/systems/save'
import { resetGameState } from '@/state/gameState'
import VolumeSettingsModal from '@/components/VolumeSettingsModal.vue'

const router = useRouter()
const showLoad = ref(false)
const showVolumeSettings = ref(false)
const slotCount = getSlotCount()

function hasSave(slot: number) {
  return hasSaveInSlot(slot)
}

function onNewGame() {
  resetGameState()
  router.push('/create')
}

function loadSlot(slot: number) {
  const state = loadFromSlot(slot)
  if (state) {
    showLoad.value = false
    router.push('/daily')
  }
}
</script>

<style scoped>
.title-screen {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  position: relative;
}
.title-screen::before {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse 80% 50% at 50% 100%, rgba(201, 162, 39, 0.06) 0%, transparent 55%);
  pointer-events: none;
}
.title-header {
  text-align: center;
  margin-bottom: 2rem;
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 360px;
}
.title-frame {
  position: relative;
  color: var(--jx3-gold);
}
.title-frame-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.title-frame-inner {
  position: relative;
  z-index: 1;
  padding: 1.25rem 1.5rem;
}
.title-ornament {
  color: var(--jx3-gold);
  margin: 0.5rem 0;
}
.title-ornament .ornament-svg {
  display: block;
}
.title-main {
  font-family: 'Ma Shan Zheng', 'ZCOOL XiaoWei', serif;
  font-size: 2.4rem;
  font-weight: 400;
  margin: 0.25rem 0 0.75rem;
  color: var(--jx3-gold);
  text-shadow: 0 0 20px rgba(201, 162, 39, 0.5), 0 0 40px rgba(201, 162, 39, 0.25);
}
.subtitle-wrap {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin: 0;
  font-size: 0.95rem;
  color: var(--jx3-text-dim);
}
.subtitle-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--jx3-border));
}
.subtitle-wrap .subtitle-line:last-of-type {
  background: linear-gradient(90deg, var(--jx3-border), transparent);
}
.subtitle {
  white-space: normal;
  text-align: center;
  max-width: 100%;
}
@media (max-width: 400px) {
  .subtitle { font-size: 0.85rem; }
  .title-credit { font-size: 0.75rem; }
}
.title-credit {
  position: absolute;
  right: 1rem;
  bottom: 1rem;
  margin: 0;
  font-size: 0.95rem;
  color: var(--jx3-text-dim);
  white-space: nowrap;
  z-index: 1;
}
.menu {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  width: 100%;
  max-width: 280px;
  position: relative;
  z-index: 1;
}
.menu-btn {
  padding: 0.75rem 1.5rem;
  font-size: 1rem;
}
.jx3-btn.slot { text-align: left; }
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
  max-width: 90vw;
}
.load-slots { display: flex; flex-direction: column; gap: 0.75rem; }
.modal-title {
  font-family: 'ZCOOL XiaoWei', serif;
  color: var(--jx3-gold);
  margin: 0 0 0.5rem;
}
</style>
