<template>
  <div class="app" @click.capture="onAppClick">
    <div class="app-texture" aria-hidden="true"></div>
    <div class="app-view">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </div>
  </div>
</template>

<script setup lang="ts">
import { playSfx } from '@/systems/sound'
import type { SfxId } from '@/systems/sound'

const VALID_SFX: SfxId[] = ['click', 'splash', 'dig', 'sizzle', 'pour', 'craft', 'toilet', 'page']
function onAppClick(e: MouseEvent) {
  const btn = (e.target as HTMLElement).closest('button')
  if (!btn) return
  const id = (btn as HTMLButtonElement).dataset?.sound as SfxId | undefined
  const sfxId = id && VALID_SFX.includes(id) ? id : 'click'
  playSfx(sfxId)
}
</script>

<style>
* { box-sizing: border-box; }

:root {
  --jx3-bg: #080610;
  --jx3-bg-mid: #100918;
  --jx3-bg-card: rgba(10, 6, 18, 0.96);
  --jx3-gold: #c9a227;
  --jx3-gold-bright: #f0c84a;
  --jx3-gold-dim: rgba(201, 162, 39, 0.35);
  --jx3-red: #8c1a1a;
  --jx3-red-bright: #c03030;
  --jx3-border: rgba(201, 162, 39, 0.45);
  --jx3-border-inner: rgba(201, 162, 39, 0.15);
  --jx3-text: #e8d8b0;
  --jx3-text-dim: rgba(232, 216, 176, 0.55);
  --jx3-shadow: 0 4px 24px rgba(0, 0, 0, 0.7);
}

html, body, #app {
  margin: 0;
  padding: 0;
  width: 100%;
  min-height: 100vh;
  min-height: 100dvh;
  overflow-x: hidden;
  background: linear-gradient(160deg, var(--jx3-bg) 0%, var(--jx3-bg-mid) 40%, #0d0612 100%);
  font-family: 'Noto Serif SC', 'ZCOOL XiaoWei', serif;
  color: var(--jx3-text);
}

.app {
  position: relative;
  width: 100%;
  min-height: 100vh;
  min-height: 100dvh;
  background: linear-gradient(160deg, var(--jx3-bg) 0%, var(--jx3-bg-mid) 40%, #0d0612 100%);
}

/* 背景铺满整屏，延伸到安全区外，避免手机四周黑边 */
.app::before {
  content: '';
  position: fixed;
  z-index: -2;
  top: calc(-1 * env(safe-area-inset-top, 0px));
  left: calc(-1 * env(safe-area-inset-left, 0px));
  right: calc(-1 * env(safe-area-inset-right, 0px));
  bottom: calc(-1 * env(safe-area-inset-bottom, 0px));
  background: linear-gradient(160deg, var(--jx3-bg) 0%, var(--jx3-bg-mid) 40%, #0d0612 100%);
}

.app-texture {
  position: fixed;
  top: calc(-1 * env(safe-area-inset-top, 0px));
  left: calc(-1 * env(safe-area-inset-left, 0px));
  right: calc(-1 * env(safe-area-inset-right, 0px));
  bottom: calc(-1 * env(safe-area-inset-bottom, 0px));
  z-index: -1;
  pointer-events: none;
  opacity: 0.04;
  background-image:
    repeating-linear-gradient(0deg, var(--jx3-gold) 0px, transparent 1px, transparent 24px),
    repeating-linear-gradient(90deg, var(--jx3-gold) 0px, transparent 1px, transparent 24px);
}

.app-view {
  position: relative;
  z-index: 1;
  padding: 12px;
  min-height: 100vh;
  box-sizing: border-box;
}
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

/* JX3 reusable panel */
.jx3-panel {
  background: var(--jx3-bg-card);
  border: 1px solid var(--jx3-border);
  box-shadow: inset 0 0 0 1px var(--jx3-border-inner), var(--jx3-shadow);
  border-radius: 8px;
  padding: 1rem;
}

/* JX3 section heading with decorative lines */
.jx3-heading {
  font-family: 'ZCOOL XiaoWei', serif;
  color: var(--jx3-gold);
  font-size: 1.1rem;
  margin: 0 0 0.5rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.jx3-heading::before,
.jx3-heading::after {
  content: '';
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--jx3-border));
}
.jx3-heading::after {
  background: linear-gradient(90deg, var(--jx3-border), transparent);
}

/* JX3 secondary button */
.jx3-btn {
  font-family: inherit;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  cursor: pointer;
  background: var(--jx3-bg-card);
  color: var(--jx3-text);
  border: 1px solid var(--jx3-border);
  transition: background 0.2s, color 0.2s, box-shadow 0.2s;
}
.jx3-btn:hover:not(:disabled) {
  background: rgba(20, 14, 28, 0.98);
  color: var(--jx3-gold-bright);
  box-shadow: 0 0 12px var(--jx3-gold-dim);
}
.jx3-btn:disabled { opacity: 0.5; cursor: not-allowed; }

/* JX3 primary button */
.jx3-btn-primary {
  font-family: inherit;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  cursor: pointer;
  background: linear-gradient(180deg, var(--jx3-gold-bright) 0%, var(--jx3-gold) 100%);
  color: #1a0f00;
  border: 1px solid var(--jx3-gold);
  font-weight: 600;
  transition: box-shadow 0.2s, filter 0.2s;
}
.jx3-btn-primary:hover:not(:disabled) {
  box-shadow: 0 0 16px var(--jx3-gold-dim);
  filter: brightness(1.1);
}
.jx3-btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

/* JX3 danger button */
.jx3-btn-danger {
  font-family: inherit;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  cursor: pointer;
  background: linear-gradient(180deg, var(--jx3-red-bright) 0%, var(--jx3-red) 100%);
  color: #fff;
  border: 1px solid var(--jx3-red-bright);
  transition: box-shadow 0.2s;
}
.jx3-btn-danger:hover:not(:disabled) {
  box-shadow: 0 0 12px rgba(140, 26, 26, 0.5);
}
</style>
