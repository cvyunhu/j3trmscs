/**
 * 事件结算审计：找出「叙事里提到得失但选项未配置对应 cost/reward/反馈」的候选事件，便于人工补全。
 * 只读扫描 data/events.json，输出全量 + 战斗/物资收集分报告。
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const eventsPath = path.join(__dirname, '..', 'data', 'events.json')
const reportPath = path.join(__dirname, '..', 'events-settlement-audit.txt')
const reportCombatPath = path.join(__dirname, '..', 'events-settlement-audit-combat.txt')
const reportExplorePath = path.join(__dirname, '..', 'events-settlement-audit-explore.txt')

const events = JSON.parse(fs.readFileSync(eventsPath, 'utf8'))
const byId = new Map(events.map(e => [e.id, e]))
const report = []
function log(msg) {
  report.push(msg)
  console.log(msg)
}

function isCombat(id) {
  return id && id.startsWith('event_combat_')
}
function isExplore(id) {
  return id && id.startsWith('event_explore_')
}
function scopeTag(eventId, targetId) {
  const c = isCombat(eventId) || isCombat(targetId)
  const e = isExplore(eventId) || isExplore(targetId)
  if (c && e) return 'both'
  if (c) return 'combat'
  if (e) return 'explore'
  return null
}

// 失败事件文案中暗示「失去物品」的关键词
const LOSS_KEYWORDS = /抢走|摸走|丢了|没了|东西没了|包被|被抢|少了一包|干粮.*没/
// 成功事件文案中暗示「获得/追回」的关键词（含物资收集常用：摸到|分到|拿到等）
const GAIN_KEYWORDS = /追回|拿回|搜到|搜了身|要回来了|获得了|捡到|摸到一点|摸到|分到|拿到|物资|一瓶水|干粮|木材/

const rollOptsNoFailCost = []
const rollOptsNoSuccessReward = []
const winEventNoReward = []

for (const ev of events) {
  if (!Array.isArray(ev.options)) continue
  for (const opt of ev.options) {
    if (!opt.roll || !opt.failEventId) continue
    const failEv = byId.get(opt.failEventId)
    if (failEv && LOSS_KEYWORDS.test(failEv.text || '')) {
      const hasCost = opt.onFailCost?.length
      if (!hasCost) {
        const scope = scopeTag(ev.id, opt.failEventId)
        rollOptsNoFailCost.push({ eventId: ev.id, title: ev.title, optionId: opt.id, failEventId: opt.failEventId, failTitle: failEv.title, scope })
      }
    }
    if (!opt.roll || !opt.successEventId) continue
    const successEv = byId.get(opt.successEventId)
    if (successEv && GAIN_KEYWORDS.test(successEv.text || '')) {
      const hasReward = opt.onSuccessReward?.length || (opt.reward?.length)
      if (!hasReward) {
        const okOpt = successEv.options?.find(o => o.id === 'ok' || o.id === 'take' || o.text?.includes('走') || o.text?.includes('撤'))
        const nextHasReward = okOpt && (okOpt.reward?.length)
        if (!nextHasReward) {
          const scope = scopeTag(ev.id, opt.successEventId)
          rollOptsNoSuccessReward.push({ eventId: ev.id, title: ev.title, optionId: opt.id, successEventId: opt.successEventId, successTitle: successEv.title, scope })
        }
      }
    }
  }
  if (ev.id.endsWith('_win') || ev.id.endsWith('_get')) {
    const hasGain = GAIN_KEYWORDS.test(ev.text || '')
    if (hasGain && ev.options?.length) {
      const hasAnyReward = ev.options.some(o => o.reward?.length)
      if (!hasAnyReward) {
        const scope = isCombat(ev.id) ? 'combat' : isExplore(ev.id) ? 'explore' : null
        winEventNoReward.push({ eventId: ev.id, title: ev.title, scope })
      }
    }
  }
}

function inScope(scope, filter) {
  if (!filter) return true
  if (filter === 'combat') return scope === 'combat' || scope === 'both'
  if (filter === 'explore') return scope === 'explore' || scope === 'both'
  return true
}

log('========== 事件结算审计（叙事与数值一致性候选） ==========')
log('')
log('--- 1. 带 roll 且失败事件文案暗示「失去物品」，但选项无 onFailCost ---')
log(`共 ${rollOptsNoFailCost.length} 条，建议补 onFailCost 并写 failFeedbackText`)
rollOptsNoFailCost.forEach(({ eventId, title, optionId, failEventId, failTitle }) => {
  log(`  ${eventId} [${title}] 选项 ${optionId} -> ${failEventId} [${failTitle}]`)
})
log('')
log('--- 2. 带 roll 且成功事件文案暗示「获得/追回」，但选项与下一事件均无 reward ---')
log(`共 ${rollOptsNoSuccessReward.length} 条，建议在成功事件选项或 onSuccessReward 中补 reward`)
rollOptsNoSuccessReward.forEach(({ eventId, title, optionId, successEventId, successTitle }) => {
  log(`  ${eventId} [${title}] 选项 ${optionId} -> ${successEventId} [${successTitle}]`)
})
log('')
log('--- 3. _win/_get 事件文案暗示获得，但本事件选项无 reward ---')
log(`共 ${winEventNoReward.length} 条，建议在「走/撤/确定」等选项上补 reward`)
winEventNoReward.forEach(({ eventId, title }) => log(`  ${eventId} [${title}]`))
log('')
log('以上为候选，需人工核对叙事后补 cost/reward 与 successFeedbackText/failFeedbackText。')

fs.writeFileSync(reportPath, report.join('\n'), 'utf8')
console.log('\n报告已写入: ' + reportPath)

function buildSection(lines, list, format) {
  const out = []
  list.forEach((item) => { out.push(format(item)) })
  return lines.concat(out)
}

function writeScopedReport(filePath, scopeFilter, label) {
  const out = []
  out.push(`========== 事件结算审计（${label}） ==========`)
  out.push('')
  const failList = rollOptsNoFailCost.filter((r) => inScope(r.scope, scopeFilter))
  out.push('--- 1. 带 roll 且失败事件文案暗示「失去物品」，但选项无 onFailCost ---')
  out.push(`共 ${failList.length} 条，建议补 onFailCost 并写 failFeedbackText`)
  failList.forEach(({ eventId, title, optionId, failEventId, failTitle }) => {
    out.push(`  ${eventId} [${title}] 选项 ${optionId} -> ${failEventId} [${failTitle}]`)
  })
  out.push('')
  const successList = rollOptsNoSuccessReward.filter((r) => inScope(r.scope, scopeFilter))
  out.push('--- 2. 带 roll 且成功事件文案暗示「获得/追回」，但选项与下一事件均无 reward ---')
  out.push(`共 ${successList.length} 条，建议在成功事件选项或 onSuccessReward 中补 reward`)
  successList.forEach(({ eventId, title, optionId, successEventId, successTitle }) => {
    out.push(`  ${eventId} [${title}] 选项 ${optionId} -> ${successEventId} [${successTitle}]`)
  })
  out.push('')
  const winList = winEventNoReward.filter((r) => inScope(r.scope, scopeFilter))
  out.push('--- 3. _win/_get 事件文案暗示获得，但本事件选项无 reward ---')
  out.push(`共 ${winList.length} 条，建议在「走/撤/确定」等选项上补 reward`)
  winList.forEach(({ eventId, title }) => out.push(`  ${eventId} [${title}]`))
  out.push('')
  out.push('以上为候选，需人工核对叙事后补 cost/reward 与 successFeedbackText/failFeedbackText。')
  fs.writeFileSync(filePath, out.join('\n'), 'utf8')
  console.log('报告已写入: ' + filePath)
}

writeScopedReport(reportCombatPath, 'combat', '仅战斗事件 event_combat_*')
writeScopedReport(reportExplorePath, 'explore', '仅物资收集事件 event_explore_*')
