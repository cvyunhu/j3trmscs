<template>
  <span class="jx3-icon" :style="{ width: size + 'px', height: size + 'px' }">
    <!-- 状态 -->
    <svg v-if="name === 'energy'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 22c-3 0-5-2-5-5 0-2 2-5 5-8 3 3 5 6 5 8 0 3-2 5-5 5zM12 10v2M12 4v2"/></svg>
    <svg v-else-if="name === 'mood'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>
    <svg v-else-if="name === 'gold'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2L14 8h4l-3 4 2 6-5-4-5 4 2-6-3-4h4l2-6z"/></svg>
    <svg v-else-if="name === 'yuan'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M12 10v6M9 13h6"/></svg>
    <!-- 导航 -->
    <svg v-else-if="name === 'action'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2l4 4-8 14-4-4 8-14z"/><path d="M10 6l4 4"/></svg>
    <svg v-else-if="name === 'home'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/></svg>
    <svg v-else-if="name === 'social'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="9" cy="7" r="4"/><circle cx="15" cy="7" r="4"/><path d="M5 20c0-3 2.5-5 4-5s4 2 4 5M15 20c0-3 2.5-5 4-5s4 2 4 5"/></svg>
    <svg v-else-if="name === 'bag'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
    <svg v-else-if="name === 'attributes'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/></svg>
    <svg v-else-if="name === 'achievement'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2l2.4 7.4h7.6l-6 4.6 2.3 7-6-4.6-6 4.6 2.3-7-6-4.6h7.6z"/></svg>
    <svg v-else-if="name === 'save'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8"/><path d="M7 3v5h8"/></svg>
    <!-- 家园 -->
    <svg v-else-if="name === 'toilet'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="5" y="4" width="6" height="4" rx="1"/><path d="M8 8v10M6 18h4"/><path d="M15 6l2 4v10H9V10l2-4"/></svg>
    <svg v-else-if="name === 'fish'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M18 11c0-4-2.5-7-6-7S4 7 4 11s2.5 7 6 7 8-3 8-7z"/><path d="M4 11h14"/><path d="M10 8l-2 3 2 3M14 8l2 3-2 3"/></svg>
    <svg v-else-if="name === 'mail'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 7l10 7 10-7"/></svg>
    <svg v-else-if="name === 'cook'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 20h16"/><path d="M6 20V8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v12"/><path d="M12 6v2M10 10h4M12 14v-2"/></svg>
    <svg v-else-if="name === 'wine'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 2h8v6a4 4 0 0 1-2 3.46V20H10v-8.54A4 4 0 0 1 8 8V2z"/><path d="M12 8v4"/></svg>
    <svg v-else-if="name === 'perfume'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="10" r="3"/><path d="M12 13v8M9 21h6"/><path d="M5 6l2-3M19 6l-2-3"/></svg>
    <svg v-else-if="name === 'seed'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 22v-4M12 6c2 0 4-2 4-4s-2-2-4-2-4 0-4 2 2 4 4 4z"/><path d="M12 8v6a4 4 0 0 1-4 4H6"/></svg>
    <svg v-else-if="name === 'harvest'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 20l4-8 4 8M6 12l2-4 2 4 2-4 2 4"/><path d="M4 8V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2"/></svg>
    <svg v-else-if="name === 'upgrade'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
    <svg v-else-if="name === 'back'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
    <!-- 音效/音乐开关 -->
    <svg v-else-if="name === 'sfxOn'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 10.5a2.5 2.5 0 0 1 0 3M17.5 8a5 5 0 0 1 0 8"/></svg>
    <svg v-else-if="name === 'sfxOff'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>
    <svg v-else-if="name === 'musicOn'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>
    <svg v-else-if="name === 'musicOff'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/><line x1="2" y1="2" x2="22" y2="22"/></svg>
  </span>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    name: 'energy' | 'mood' | 'gold' | 'yuan' | 'action' | 'home' | 'social' | 'bag' | 'attributes' | 'achievement' | 'save' | 'toilet' | 'fish' | 'mail' | 'cook' | 'wine' | 'perfume' | 'seed' | 'harvest' | 'upgrade' | 'back' | 'sfxOn' | 'sfxOff' | 'musicOn' | 'musicOff'
    size?: number
  }>(),
  { size: 20 }
)
</script>

<style scoped>
.jx3-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.jx3-icon svg {
  width: 100%;
  height: 100%;
}
</style>
