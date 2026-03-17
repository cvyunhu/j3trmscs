import { getRawState, addInventoryItem, removeInventoryItem, getInventoryItemCount, setAttributes } from '@/state/gameState'
import buildingsData from '@/../data/buildings.json'
import type { BuildingDef } from '@/types'

const buildings = buildingsData as BuildingDef[]

/** 每日饥饿自然下降量；吃 1 份食物回复量 */
const HUNGER_DAILY_DECAY = 25
const HUNGER_PER_FOOD = 30
const HUNGER_MAX = 100

export function applyDailyOutput(): void {
  const state = getRawState()
  if (state.day < 0) return
  for (const home of state.home) {
    const def = buildings.find(b => b.id === home.buildingId)
    if (!def?.dailyOutput?.length) continue
    for (const out of def.dailyOutput) {
      const count = out.count * home.level
      if (count > 0) addInventoryItem(out.itemId, count)
    }
  }
}

/** 可抵每日消耗「1 份食物」的物品 id，按优先消耗顺序排列；吃任一份都会回复饥饿度 */
export const FOOD_ITEM_IDS = [
  'food_bread',
  'veg_wheat', 'veg_greens', 'veg_turnip', 'veg_gourd',
  'veg_rice', 'veg_eggplant', 'veg_tomato',
  'fruit_strawberry', 'fruit_apple',
  'fish_meat',
  'snack_combo'
] as const

function consumeOneFood(): boolean {
  for (const itemId of FOOD_ITEM_IDS) {
    if (getInventoryItemCount(itemId) >= 1) {
      removeInventoryItem(itemId, 1)
      return true
    }
  }
  return false
}

/** 每日消耗：末世后（day >= 0）每推进一天扣饥饿度、1 食物、1 水；饥饿先衰减，再靠吃 1 份食物回复。食物可为干粮、自家菜或鱼肉。若无法满足则返回 false（触发物资耗尽结局） */
export function applyDailyConsumption(): boolean {
  const state = getRawState()
  if (state.day < 0) return true

  const curHunger = state.attributes.hunger ?? 80
  const afterDecay = Math.max(0, curHunger - HUNGER_DAILY_DECAY)

  if (!consumeOneFood()) return false
  const afterFood = Math.min(HUNGER_MAX, afterDecay + HUNGER_PER_FOOD)
  setAttributes({ hunger: afterFood })

  if (getInventoryItemCount('water') < 1) return false
  removeInventoryItem('water', 1)
  return true
}
