<template>
  <div v-if="modelValue" class="modal" @click.self="$emit('update:modelValue', false)">
    <div class="modal-content jx3-panel volume-settings-panel">
      <h3 class="modal-title">音量设置</h3>
      <div class="volume-row">
        <label class="volume-label">BGM</label>
        <input
          v-model.number="musicVolume"
          type="range"
          min="0"
          max="100"
          class="volume-slider"
          @input="onMusicInput"
        />
      </div>
      <div class="volume-row">
        <label class="volume-label">音效</label>
        <input
          v-model.number="sfxVolume"
          type="range"
          min="0"
          max="100"
          class="volume-slider"
          @input="onSfxInput"
        />
      </div>
      <button type="button" class="jx3-btn" @click="$emit('update:modelValue', false)">关闭</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import {
  getMusicVolume,
  setMusicVolume,
  getMuteMusic,
  setMuteMusic,
  getSfxVolume,
  setSfxVolume
} from '@/systems/sound'
import { startAmbientForCurrentRoute } from '@/router'

const props = defineProps<{ modelValue: boolean }>()
defineEmits<{ 'update:modelValue': [value: boolean] }>()

const musicVolume = ref(Math.round(getMusicVolume() * 100))
const sfxVolume = ref(Math.round(getSfxVolume() * 100))

watch(() => props.modelValue, (open) => {
  if (open) {
    musicVolume.value = Math.round(getMusicVolume() * 100)
    sfxVolume.value = Math.round(getSfxVolume() * 100)
    if (musicVolume.value > 0 && getMuteMusic()) {
      setMuteMusic(false)
      startAmbientForCurrentRoute()
    }
  }
})

function onMusicInput() {
  const v = Math.max(0, Math.min(100, Number(musicVolume.value)))
  setMusicVolume(v / 100)
  if (v > 0) {
    setMuteMusic(false)
    startAmbientForCurrentRoute()
  } else {
    setMuteMusic(true)
  }
}

function onSfxInput() {
  const v = Math.max(0, Math.min(100, Number(sfxVolume.value)))
  setSfxVolume(v / 100)
}
</script>

<style scoped>
.volume-settings-panel {
  min-width: 280px;
}
.volume-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}
.volume-label {
  flex: 0 0 4em;
  font-size: 0.95rem;
  color: var(--jx3-text);
}
.volume-slider {
  flex: 1;
  height: 28px;
  -webkit-appearance: none;
  appearance: none;
  background: linear-gradient(to right, var(--jx3-bg-card), var(--jx3-gold-dim));
  border-radius: 4px;
  outline: none;
  touch-action: none;
}
.volume-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 24px;
  height: 24px;
  background: var(--jx3-gold);
  border-radius: 50%;
  cursor: pointer;
  border: 1px solid var(--jx3-border);
}
.volume-slider::-moz-range-thumb {
  width: 24px;
  height: 24px;
  background: var(--jx3-gold);
  border-radius: 50%;
  cursor: pointer;
  border: 1px solid var(--jx3-border);
}
</style>
