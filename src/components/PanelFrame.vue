<template>
  <div class="panel-frame-wrapper jx3-panel">
    <div class="panel-frame-corners">
      <svg class="corner corner-tl" viewBox="0 0 32 32"><path d="M0 12 L0 0 L12 0" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.7"/><polygon points="8,4 10,6 8,8 6,6" fill="currentColor" opacity="0.8"/></svg>
      <svg class="corner corner-tr" viewBox="0 0 32 32"><path d="M20 0 L32 0 L32 12" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.7"/><polygon points="24,6 26,8 24,10 22,8" fill="currentColor" opacity="0.8"/></svg>
      <svg class="corner corner-bl" viewBox="0 0 32 32"><path d="M0 20 L0 32 L12 32" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.7"/><polygon points="6,24 8,26 6,28 4,26" fill="currentColor" opacity="0.8"/></svg>
      <svg class="corner corner-br" viewBox="0 0 32 32"><path d="M20 32 L32 32 L32 20" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.7"/><polygon points="24,22 26,24 24,26 22,24" fill="currentColor" opacity="0.8"/></svg>
    </div>
    <div class="panel-frame-content">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
</script>

<style scoped>
.panel-frame-wrapper {
  position: relative;
  padding: 1rem;
}
.panel-frame-corners {
  pointer-events: none;
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: inherit;
}
.corner {
  position: absolute;
  width: 28px;
  height: 28px;
  color: var(--jx3-border);
}
.corner-tl { top: 4px; left: 4px; }
.corner-tr { top: 4px; right: 4px; transform: rotate(90deg); }
.corner-bl { bottom: 4px; left: 4px; transform: rotate(-90deg); }
.corner-br { bottom: 4px; right: 4px; transform: rotate(180deg); }
.panel-frame-content {
  position: relative;
  z-index: 1;
}
</style>
