/**
 * 为带 roll 的选项补充默认 successFeedbackText / failFeedbackText（晋江番茄风兜底句）
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const eventsPath = path.join(__dirname, '..', 'data', 'events.json')

const SUCCESS_LINES = [
  '事遂人愿，这一把没白赌。',
  '运气站在你这边，成了。',
  '顺了。',
  '没白试这一把。',
  '如你所愿。'
]
const FAIL_LINES = [
  '时运不济，只好认了。',
  '事与愿违，下次再说。',
  '没成，认了。',
  '这一把没赌对。',
  '只好作罢。'
]

const events = JSON.parse(fs.readFileSync(eventsPath, 'utf8'))
let added = 0

for (const ev of events) {
  if (!Array.isArray(ev.options)) continue
  for (let i = 0; i < ev.options.length; i++) {
    const opt = ev.options[i]
    if (!opt.roll) continue
    const idx = i % SUCCESS_LINES.length
    if (!opt.successFeedbackText) {
      opt.successFeedbackText = SUCCESS_LINES[idx]
      added++
    }
    if (!opt.failFeedbackText) {
      opt.failFeedbackText = FAIL_LINES[idx]
    }
  }
}

fs.writeFileSync(eventsPath, JSON.stringify(events, null, 2), 'utf8')
console.log('Added default feedback text to', added, 'options with roll')