/**
 * 为 20 个门派的 event_<id>_daily 选项 s1～s20 添加：s10 添加 statDelta，其余添加 onSuccessBuffsToAdd。
 * 约定：序号 10 = statDelta（永久属性），其余 19 个 = buff（effectTag <门派id>_<序号>，durationDays 1）。
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const eventsPath = path.join(__dirname, '..', 'data', 'events.json')
const factionsPath = path.join(__dirname, '..', 'data', 'factions.json')

const factions = JSON.parse(fs.readFileSync(factionsPath, 'utf8'))
const factionIds = new Set(factions.map(f => f.id))
const events = JSON.parse(fs.readFileSync(eventsPath, 'utf8'))

const STAT_SLOT = 10
let patched = 0

for (const ev of events) {
  const m = ev.id && ev.id.match(/^event_(.+)_daily$/)
  if (!m || !factionIds.has(m[1])) continue
  const factionId = m[1]
  if (!Array.isArray(ev.options)) continue
  for (const opt of ev.options) {
    const slotMatch = opt.id && opt.id.match(/^s(\d+)$/)
    if (!slotMatch) continue
    const slot = parseInt(slotMatch[1], 10)
    if (slot < 1 || slot > 20) continue
    if (slot === STAT_SLOT) {
      if (!opt.statDelta) {
        opt.statDelta = { strength: 1 }
        patched++
      }
    } else {
      const tag = `${factionId}_${slot}`
      if (!opt.onSuccessBuffsToAdd?.length) {
        opt.onSuccessBuffsToAdd = [{ effectTag: tag, durationDays: 1 }]
        patched++
      } else if (!opt.onSuccessBuffsToAdd.some(b => b.effectTag === tag)) {
        opt.onSuccessBuffsToAdd.push({ effectTag: tag, durationDays: 1 })
        patched++
      }
    }
  }
}

fs.writeFileSync(eventsPath, JSON.stringify(events, null, 2), 'utf8')
console.log('Patched', patched, 'options (statDelta or onSuccessBuffsToAdd)')
