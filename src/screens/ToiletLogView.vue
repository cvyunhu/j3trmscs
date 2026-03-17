<template>
  <div class="toilet-log-screen screen-bg">
    <div class="screen-bg-overlay" aria-hidden="true"></div>
    <div class="toilet-log-content">
      <h1 class="screen-title">厕所日志</h1>
      <p class="hint">记录你在末世里的每一次如厕（误）。</p>

      <!-- 用于生成分享长图的区域 -->
      <div ref="shareAreaRef" class="share-area jx3-panel">
        <div class="share-area-inner">
          <div class="log-header">
            <span class="log-title">剑网三·末世重生</span>
            <span class="log-subtitle">—— 厕所日志 ——</span>
            <span class="log-owner">{{ logOwnerLabel }}</span>
          </div>
          <div v-if="!aggregated.length" class="log-empty">
            暂无记录。快去家园上个厕所吧～
          </div>
          <div v-else class="log-entries">
            <div
              v-for="row in aggregated"
              :key="row.day"
              class="log-entry"
            >
              <div class="log-day">{{ dayLabel(row.day) }}</div>
              <p class="log-text">{{ formatEntry(row) }}</p>
            </div>
          </div>
        </div>
      </div>

      <div class="actions">
        <button class="jx3-btn" :disabled="shareMessage === '生成中…'" @click="shareAsImage">
          分享长图
        </button>
        <p v-if="shareMessage" class="share-hint">{{ shareMessage }}</p>
        <button class="jx3-btn back-btn" @click="$router.push('/home')">
          <Jx3Icons name="back" :size="18" /> 返回
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { gameState } from '@/state/gameState'
import Jx3Icons from '@/components/Jx3Icons.vue'
import factionsData from '@/../data/factions.json'

const factions = factionsData as { id: string; name: string }[]
import html2canvas from 'html2canvas'
import { Capacitor } from '@capacitor/core'
import { Share } from '@capacitor/share'
import { Filesystem, Directory } from '@capacitor/filesystem'

const shareAreaRef = ref<HTMLElement | null>(null)
const shareMessage = ref('')

const rawLog = computed(() => gameState.value.toiletLog ?? [])

/** 玩家名字（用于截图标识） */
const playerName = computed(() => gameState.value.profile?.name?.trim() || '未命名')
/** 门派显示名（用于截图标识） */
const factionName = computed(() => {
  const id = gameState.value.profile?.factionId
  if (!id) return ''
  const f = factions.find(x => x.id === id)
  return f?.name ?? ''
})
/** 标题下署名：名字 · 门派 */
const logOwnerLabel = computed(() => {
  const name = playerName.value
  const faction = factionName.value
  return faction ? `${name} · ${faction}` : name
})

/** 按天聚合：{ day, total, noPaper } */
const aggregated = computed(() => {
  const map = new Map<number, { total: number; noPaper: number }>()
  for (const { day, hadPaper } of rawLog.value) {
    const cur = map.get(day) ?? { total: 0, noPaper: 0 }
    cur.total += 1
    if (!hadPaper) cur.noPaper += 1
    map.set(day, cur)
  }
  return Array.from(map.entries())
    .map(([day, data]) => ({ day, ...data }))
    .sort((a, b) => a.day - b.day)
})

/** 末世有纸时的短句尾（不重复「有纸/体面/讲究」） */
const MOOD_APOCALYPSE: string[] = [
  '人生赢家。',
  '感动落泪。',
  '值得感恩。',
  '从有纸开始。',
  '值了。'
]

/** 平常有纸时的短句尾（不重复「有纸/体面/讲究」） */
const MOOD_NORMAL: string[] = [
  '安心。',
  '小确幸。',
  '完美。',
  '岁月静好。',
  '圆满解决。'
]

function dayLabel(day: number) {
  if (day < 0) return `末世前第 ${Math.abs(day)} 天`
  if (day === 0) return '末世当天'
  return `末世第 ${day} 天`
}

function pickMood(day: number): string {
  const isApocalypse = day >= 0
  const pool = isApocalypse ? MOOD_APOCALYPSE : MOOD_NORMAL
  const idx = Math.abs(day) % pool.length
  return pool[idx]
}

function formatEntry(row: { day: number; total: number; noPaper: number }): string {
  const { day, total, noPaper } = row
  if (total === 0) return '（无）'
  if (noPaper === 0) {
    const base = total === 1 ? '今日如厕 1 次，有纸，体面。' : `今日如厕 ${total} 次，次次有纸，讲究。`
    return `${base} ${pickMood(day)}`
  }
  if (total === 1 && noPaper === 1) {
    return '今日如厕 1 次，没带纸……（社死现场，懂的都懂。）'
  }
  return `今日如厕 ${total} 次，其中 ${noPaper} 次没带纸，悲。`
}

async function shareAsImage() {
  const el = shareAreaRef.value
  if (!el) return
  shareMessage.value = '生成中…'
  try {
    const canvas = await html2canvas(el, {
      useCORS: true,
      scale: 2,
      backgroundColor: '#1a1520',
      logging: false
    })
    const dataUrl = canvas.toDataURL('image/png')
    const blob = await (await fetch(dataUrl)).blob()
    const file = new File([blob], '厕所日志.png', { type: 'image/png' })

    // 1. 原生 App（Capacitor）：写入缓存后调起系统分享
    if (Capacitor.isNativePlatform()) {
      const base64 = dataUrl.replace(/^data:image\/\w+;base64,/, '')
      const path = `toilet-log-${Date.now()}.png`
      await Filesystem.writeFile({
        path,
        data: base64,
        directory: Directory.Cache
      })
      const { uri } = await Filesystem.getUri({ path, directory: Directory.Cache })
      await Share.share({
        title: '剑网三·末世重生 - 厕所日志',
        url: uri,
        dialogTitle: '分享长图'
      })
      shareMessage.value = ''
      return
    }

    // 2. Web：优先使用原生分享（支持文件的浏览器）
    if (navigator.share && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: '剑网三·末世重生 - 厕所日志',
        files: [file]
      })
      shareMessage.value = ''
      return
    }

    // 3. 降级：新窗口打开图片，手机可长按保存
    const w = window.open('', '_blank')
    if (w) {
      w.document.write(`<html><head><meta name="viewport" content="width=device-width,initial-scale=1"/><title>厕所日志</title></head><body style="margin:0;background:#1a1520;display:flex;flex-direction:column;align-items:center;padding:12px;"><img src="${dataUrl}" style="max-width:100%;border-radius:8px;" alt="厕所日志"/><p style="color:#999;font-size:14px;margin-top:12px;">长按图片可保存</p></body></html>`)
      w.document.close()
      shareMessage.value = '已在新窗口打开，长按图片可保存'
    } else {
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = '厕所日志.png'
      a.click()
      shareMessage.value = '正在下载'
    }
    setTimeout(() => { shareMessage.value = '' }, 3000)
  } catch (e) {
    console.error('分享长图失败', e)
    shareMessage.value = '分享失败，请重试'
    setTimeout(() => { shareMessage.value = '' }, 3000)
  }
}
</script>

<style scoped>
.toilet-log-screen {
  min-height: 100vh;
  padding: 1rem;
  max-width: 520px;
  margin: 0 auto;
}
.toilet-log-content {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.screen-title {
  font-family: 'ZCOOL XiaoWei', serif;
  color: var(--jx3-gold);
  margin: 0 0 0.25rem;
}
.hint {
  font-size: 0.9rem;
  color: var(--jx3-text-dim);
  margin: 0;
}
.share-area {
  padding: 1rem;
  background: var(--jx3-bg-card);
  border: 1px solid var(--jx3-border);
  border-radius: 8px;
}
.share-area-inner {
  color: var(--jx3-text);
}
.log-header {
  text-align: center;
  margin-bottom: 1rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--jx3-border);
}
.log-title {
  display: block;
  font-family: 'ZCOOL XiaoWei', serif;
  font-size: 1.1rem;
  color: var(--jx3-gold);
}
.log-subtitle {
  font-size: 0.85rem;
  color: var(--jx3-text-dim);
}
.log-owner {
  display: block;
  margin-top: 0.35rem;
  font-size: 0.9rem;
  color: var(--jx3-text-dim);
}
.log-empty {
  text-align: center;
  color: var(--jx3-text-dim);
  padding: 1.5rem;
}
.log-entries {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.log-entry {
  padding: 0.5rem 0;
  border-bottom: 1px dashed rgba(255,255,255,0.1);
}
.log-entry:last-child {
  border-bottom: none;
}
.log-day {
  font-weight: 600;
  color: var(--jx3-gold);
  margin-bottom: 0.25rem;
  font-size: 0.95rem;
}
.log-text {
  margin: 0;
  font-size: 0.95rem;
  line-height: 1.5;
  color: var(--jx3-text);
}
.actions {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.share-hint {
  margin: 0;
  font-size: 0.9rem;
  color: var(--jx3-text-dim);
}
.back-btn {
  width: 100%;
}
</style>
