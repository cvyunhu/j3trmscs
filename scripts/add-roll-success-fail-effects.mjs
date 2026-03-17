/**
 * 为带 roll 的选项补充默认成功收益与失败惩罚（若尚未有 onSuccess/onFail 属性变化）。
 * 成功：心情+3、体力+2；失败：心情-3、体力-2。
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const eventsPath = path.join(__dirname, '..', 'data', 'events.json')

const DEFAULT_SUCCESS_ATTR = { mood: 3, energy: 2 }
const DEFAULT_FAIL_ATTR = { mood: -3, energy: -2 }

const events = JSON.parse(fs.readFileSync(eventsPath, 'utf8'))
let addedSuccess = 0
let addedFail = 0

for (const ev of events) {
  if (!Array.isArray(ev.options)) continue
  for (const opt of ev.options) {
    if (!opt.roll) continue
    if (!opt.onSuccessAttributeDelta) {
      opt.onSuccessAttributeDelta = { ...DEFAULT_SUCCESS_ATTR }
      addedSuccess++
    }
    if (!opt.onFailAttributeDelta) {
      opt.onFailAttributeDelta = { ...DEFAULT_FAIL_ATTR }
      addedFail++
    }
  }
}

fs.writeFileSync(eventsPath, JSON.stringify(events, null, 2), 'utf8')
console.log('Added default onSuccessAttributeDelta to', addedSuccess, 'options')
console.log('Added default onFailAttributeDelta to', addedFail, 'options')
