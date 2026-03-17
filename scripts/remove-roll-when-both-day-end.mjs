/**
 * 进入下一天不骰点：
 * 1) successEventId 与 failEventId 均为 event_day_end → 去掉 roll，nextEventId 设为 event_day_end
 * 2) successEventId 为 event_advance_day（进入下一天）→ 去掉 roll，nextEventId 设为 event_advance_day
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const eventsPath = path.join(__dirname, '..', 'data', 'events.json')

const events = JSON.parse(fs.readFileSync(eventsPath, 'utf8'))
let removedDayEnd = 0
let removedAdvance = 0

for (const ev of events) {
  if (!Array.isArray(ev.options)) continue
  for (const opt of ev.options) {
    if (!opt.roll) continue
    if (opt.successEventId === 'event_day_end' && opt.failEventId === 'event_day_end') {
      delete opt.roll
      delete opt.successEventId
      delete opt.failEventId
      if (opt.nextEventId !== 'event_day_end') opt.nextEventId = 'event_day_end'
      removedDayEnd++
    } else if (opt.successEventId === 'event_advance_day') {
      delete opt.roll
      delete opt.successEventId
      delete opt.failEventId
      if (opt.nextEventId !== 'event_advance_day') opt.nextEventId = 'event_advance_day'
      removedAdvance++
    }
  }
}

fs.writeFileSync(eventsPath, JSON.stringify(events, null, 2), 'utf8')
console.log('Removed roll: ', removedDayEnd, 'options (both event_day_end), ', removedAdvance, 'options (event_advance_day)')
