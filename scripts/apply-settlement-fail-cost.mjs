/**
 * 为审计报告中的「失败暗示失去物品但无 onFailCost」选项补全 onFailCost 与 failFeedbackText。
 * 仅处理 failEventId 以 _lose 结尾且失败事件文案含 包被|抢走|摸走|东西没了 的选项；末世前 pre_ 事件不处理。
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const eventsPath = path.join(__dirname, '..', 'data', 'events.json')

const LOSS_KEYWORDS = /包被|抢走|摸走|东西没了|丢了|被抢|没了|东西被抢/
const DEFAULT_FAIL_COST = [{ itemId: 'food_bread', count: 1 }]
const DEFAULT_FAIL_FEEDBACK = '包被抢走，干粮少了一包。'

const events = JSON.parse(fs.readFileSync(eventsPath, 'utf8'))
const byId = new Map(events.map(e => [e.id, e]))
let applied = 0

for (const ev of events) {
  if (ev.id.startsWith('pre_')) continue
  if (!Array.isArray(ev.options)) continue
  for (const opt of ev.options) {
    if (!opt.roll || !opt.failEventId || opt.onFailCost?.length) continue
    const failEv = byId.get(opt.failEventId)
    if (!failEv || !failEv.id.endsWith('_lose')) continue
    if (!LOSS_KEYWORDS.test(failEv.text || '')) continue
    opt.onFailCost = DEFAULT_FAIL_COST
    if (!opt.failFeedbackText || opt.failFeedbackText === '时运不济，只好认了。' || opt.failFeedbackText === '事与愿违，下次再说。') {
      opt.failFeedbackText = DEFAULT_FAIL_FEEDBACK
    }
    applied++
  }
}

fs.writeFileSync(eventsPath, JSON.stringify(events, null, 2), 'utf8')
console.log('Applied onFailCost + failFeedbackText to', applied, 'options')
