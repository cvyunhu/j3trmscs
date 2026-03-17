/**
 * 事件选项 Roll 分支全覆盖：对没有 roll 的选项添加 roll + successEventId + failEventId
 * 成功 = 原 nextEventId 或 event_day_end，失败 = event_day_end
 * 排除：id 为 start 且文案为「开始今天」的选项（保持必成不骰点）
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const eventsPath = path.join(__dirname, '..', 'data', 'events.json')
const DEFAULT_ROLL = { type: 'luck', dc: 10 }
const FAIL_EVENT = 'event_day_end'

function shouldSkip(opt) {
  if (opt.roll) return true
  if (opt.id === 'start' && (opt.text === '开始今天' || (opt.text && opt.text.includes('开始今天')))) return true
  return false
}

const events = JSON.parse(fs.readFileSync(eventsPath, 'utf8'))
let added = 0
let skipped = 0

for (const ev of events) {
  if (!Array.isArray(ev.options)) continue
  for (const opt of ev.options) {
    if (shouldSkip(opt)) {
      skipped++
      continue
    }
    opt.roll = { ...DEFAULT_ROLL }
    opt.successEventId = opt.nextEventId || FAIL_EVENT
    opt.failEventId = FAIL_EVENT
    added++
  }
}

fs.writeFileSync(eventsPath, JSON.stringify(events, null, 2), 'utf8')
console.log('Added roll to', added, 'options; skipped', skipped)
