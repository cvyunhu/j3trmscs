import gardenData from '@/../data/garden.json'
import type { GameState } from '@/types'

export interface GardenSeedDef {
  id: string
  name: string
  type: 'flower' | 'vegetable' | 'grain' | 'fruit'
  growHours: number
  yieldItemId: string
  yieldCount: number
}

export type GardenPlot = NonNullable<GameState['gardenPlots']>[number]

const seeds = gardenData as GardenSeedDef[]

export function getGardenSeeds(): GardenSeedDef[] {
  return seeds
}

export function getSeedById(seedId: string): GardenSeedDef | undefined {
  return seeds.find(s => s.id === seedId)
}

export function getGrowDays(def: GardenSeedDef): number {
  // 简化为按 24 小时一日向上取整，至少 1 天
  const days = Math.ceil(def.growHours / 24)
  return days > 0 ? days : 1
}

export function isPlotMature(plot: GardenPlot, currentDay: number): boolean {
  if (!plot.seedId || plot.plantedDay == null) return false
  const def = getSeedById(plot.seedId)
  if (!def) return false
  const needDays = getGrowDays(def)
  return currentDay - plot.plantedDay >= needDays
}

export function getPlotProgress(plot: GardenPlot, currentDay: number): { current: number; total: number } | null {
  if (!plot.seedId || plot.plantedDay == null) return null
  const def = getSeedById(plot.seedId)
  if (!def) return null
  const total = getGrowDays(def)
  const passed = Math.max(0, currentDay - plot.plantedDay)
  return { current: Math.min(passed, total), total }
}

