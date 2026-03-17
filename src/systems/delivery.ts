import type { PendingDelivery } from '@/types'
import { getRawState, addInventoryItem, setPendingDeliveries, addFlag } from '@/state/gameState'
import { performRoll } from '@/systems/roll'

export interface DeliveryResult {
  pddDelivered: boolean
  pddLost: boolean
  pddBadRate?: number
  /** 本次是否发放了狗东当日达 */
  jdDelivered: boolean
}

function getBadItemRateForPdd(): number {
  const state = getRawState()
  const result = performRoll(state, 'luck', 10)
  switch (result.degree) {
    case 'critical_success':
      return 0.05
    case 'success':
      return 0.1
    case 'critical_fail':
      return 0.2
    case 'fail':
    default:
      return 0.15
  }
}

/** 对指定日期执行配送发放（当日达等），返回该次发放的 PDD 相关结果（供新一天弹窗用） */
export function applyDeliveriesForDay(day: number): DeliveryResult {
  const all: PendingDelivery[] = (getRawState().pendingDeliveries ?? []).slice()
  const result: DeliveryResult = { pddDelivered: false, pddLost: false, jdDelivered: false }

  if (!all.length) return result

  const remaining: PendingDelivery[] = []

  for (const order of all) {
    if (order.arrivalDay !== day) {
      remaining.push(order)
      continue
    }

    if (order.source === 'jd') {
      result.jdDelivered = true
      for (const it of order.items) {
        if (it.count > 0) {
          addInventoryItem(it.itemId, it.count)
        }
      }
    } else if (order.source === 'pdd') {
      if (day >= 0) {
        addFlag('pdd_orders_lost')
        result.pddLost = true
      } else {
        const badRate = getBadItemRateForPdd()
        result.pddDelivered = true
        result.pddBadRate = badRate
        for (const it of order.items) {
          if (it.count <= 0) continue
          const badCount = Math.floor(it.count * badRate)
          const goodCount = it.count - badCount
          if (goodCount > 0) {
            addInventoryItem(it.itemId, goodCount)
          }
        }
      }
    }
  }

  setPendingDeliveries(remaining)
  return result
}

/** 对当前游戏日执行配送发放（进入新一天后调用） */
export function applyDeliveriesForToday(): DeliveryResult {
  return applyDeliveriesForDay(getRawState().day)
}

export function createDeliveryOrder(
  source: PendingDelivery['source'],
  arrivalDay: number,
  items: PendingDelivery['items']
): PendingDelivery {
  return {
    id: `${source}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    source,
    arrivalDay,
    items
  }
}

