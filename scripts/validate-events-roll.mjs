/**
 * 事件-选项-Roll-反馈文案校验（只读）。扫描 data/events.json，输出缺失文本与错误引用报告。
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const eventsPath = path.join(__dirname, '..', 'data', 'events.json')
const reportPath = path.join(__dirname, '..', 'events-validation-report.txt')

const MAX_SAMPLE = 15

// 由代码特殊处理、不一定在 events 里的跳转目标
const ALLOWED_NEXT_IDS = new Set(['event_return_home', 'event_combat_rescued_roll'])
// 仅作重定向/随机入口、允许无 title/text 的事件 id
const REDIRECT_ONLY_IDS = new Set([
  'event_social_roll', 'event_explore_roll', 'event_ending_done',
  'event_hexian_random', 'event_baique_random', 'event_jiangtang_random', 'event_muqingrou_random',
  'event_kangyanbie_random', 'event_yuejiahe_random', 'event_fangziyou_random', 'event_duanfangxun_random', 'event_duanyan_random'
])

const events = JSON.parse(fs.readFileSync(eventsPath, 'utf8'))
const eventIds = new Set(events.map(e => e.id))
const validTargets = new Set([...eventIds, ...ALLOWED_NEXT_IDS])

const report = []
function log(msg) {
  report.push(msg)
  console.log(msg)
}

const emptyTitle = []
const emptyText = []
const optionEmptyText = []
const rollMissingSuccessFailId = []
const rollMissingFeedback = []
const rollNoEffects = []
const badRefs = []

for (const ev of events) {
  if (!REDIRECT_ONLY_IDS.has(ev.id)) {
    if (ev.title === '' || ev.title == null) emptyTitle.push(ev.id)
    if (ev.text === '' || ev.text == null) emptyText.push(ev.id)
  }
  if (!Array.isArray(ev.options)) continue
  for (const opt of ev.options) {
    if (opt.text === '' || opt.text == null) optionEmptyText.push({ eventId: ev.id, optionId: opt.id })
    if (opt.roll) {
      if (opt.successEventId == null || opt.failEventId == null) {
        rollMissingSuccessFailId.push({ eventId: ev.id, optionId: opt.id, hasSuccess: opt.successEventId != null, hasFail: opt.failEventId != null })
      }
      if (opt.successFeedbackText == null || opt.successFeedbackText === '' || opt.failFeedbackText == null || opt.failFeedbackText === '') {
        rollMissingFeedback.push({ eventId: ev.id, optionId: opt.id })
      }
      const hasSuccessEffect = !!(opt.attributeDelta && Object.keys(opt.attributeDelta).length) || (opt.reward?.length) || opt.goldDelta != null || opt.yuanDelta != null ||
        (opt.onSuccessAttributeDelta && Object.keys(opt.onSuccessAttributeDelta).length) || (opt.onSuccessReward?.length) || opt.onSuccessGoldDelta != null || opt.onSuccessYuanDelta != null
      const hasFailEffect = !!(opt.onFailAttributeDelta && Object.keys(opt.onFailAttributeDelta).length) || opt.onFailGoldDelta != null || opt.onFailYuanDelta != null || (opt.onFailCost?.length)
      if (!hasSuccessEffect && !hasFailEffect) rollNoEffects.push({ eventId: ev.id, optionId: opt.id })
    }
    for (const field of ['nextEventId', 'successEventId', 'failEventId']) {
      const val = opt[field]
      if (val != null && val !== '' && !validTargets.has(val)) {
        badRefs.push({ eventId: ev.id, optionId: opt.id, field, targetId: val })
      }
    }
  }
}

log('========== 事件-选项-Roll-反馈 校验报告 ==========')
log('')

log('--- 1. 事件缺失/空文本（已排除重定向用 stub：event_*_roll、event_ending_done、event_*_random）---')
log(`title 空或缺失: ${emptyTitle.length} 条`)
if (emptyTitle.length) log('  示例: ' + emptyTitle.slice(0, MAX_SAMPLE).join(', ') + (emptyTitle.length > MAX_SAMPLE ? ' ...' : ''))
log(`text 空或缺失: ${emptyText.length} 条`)
if (emptyText.length) log('  示例: ' + emptyText.slice(0, MAX_SAMPLE).join(', ') + (emptyText.length > MAX_SAMPLE ? ' ...' : ''))
log('')

log('--- 2. 选项 text 空或缺失 ---')
log(`共 ${optionEmptyText.length} 条`)
optionEmptyText.slice(0, MAX_SAMPLE).forEach(({ eventId, optionId }) => log(`  ${eventId} -> ${optionId}`))
if (optionEmptyText.length > MAX_SAMPLE) log('  ...')
log('')

log('--- 3. 带 roll 选项缺少 successEventId 或 failEventId ---')
log(`共 ${rollMissingSuccessFailId.length} 条`)
rollMissingSuccessFailId.slice(0, MAX_SAMPLE).forEach(({ eventId, optionId }) => log(`  ${eventId} -> ${optionId}`))
if (rollMissingSuccessFailId.length > MAX_SAMPLE) log('  ...')
log('')

log('--- 4. 带 roll 选项缺少 successFeedbackText 或 failFeedbackText ---')
log(`共 ${rollMissingFeedback.length} 条`)
rollMissingFeedback.slice(0, MAX_SAMPLE).forEach(({ eventId, optionId }) => log(`  ${eventId} -> ${optionId}`))
if (rollMissingFeedback.length > MAX_SAMPLE) log('  ...')
log('')

log('--- 5. 错误引用（nextEventId/successEventId/failEventId 指向不存在的事件 id）---')
log(`共 ${badRefs.length} 条`)
badRefs.slice(0, MAX_SAMPLE).forEach(({ eventId, optionId, field, targetId }) => log(`  ${eventId} -> ${optionId} 的 ${field} = "${targetId}"`))
if (badRefs.length > MAX_SAMPLE) log('  ...')
log('')

log('--- 6. 带 roll 但无任何成功/失败效果（建议运行 add-roll-success-fail-effects.mjs 补默认心情/体力）---')
log(`共 ${rollNoEffects.length} 条`)
rollNoEffects.slice(0, MAX_SAMPLE).forEach(({ eventId, optionId }) => log(`  ${eventId} -> ${optionId}`))
if (rollNoEffects.length > MAX_SAMPLE) log('  ...')
log('')

const hasIssues = emptyTitle.length || emptyText.length || optionEmptyText.length || rollMissingSuccessFailId.length || rollMissingFeedback.length || badRefs.length || rollNoEffects.length
log(hasIssues ? '存在上述问题，请按报告修补 data/events.json 或运行 add-roll-feedback-text.mjs / add-roll-success-fail-effects.mjs。' : '未发现缺失或错误引用。')

fs.writeFileSync(reportPath, report.join('\n'), 'utf8')
console.log('\n报告已写入: ' + reportPath)
