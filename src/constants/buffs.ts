import factionsData from '@/../data/factions.json'

const factions = factionsData as { id: string; name: string }[]
const factionBuffNames: Record<string, string> = {}
for (const f of factions) {
  for (let n = 1; n <= 20; n++) {
    factionBuffNames[`${f.id}_${n}`] = `${f.name}·心念${n}`
  }
}

/** effectTag → 显示名称，用于人物属性 Buff 栏及后续事件扩展 */
export const BUFF_DISPLAY_NAMES: Record<string, string> = {
  ...factionBuffNames,
  brave_boost: '勇猛',
  social_boost: '社交',
  focus_boost: '专注',
  agility_boost: '敏捷',
  risk_boost: '冒险',
  luck_token: '系统觉醒·幸运',
  scavenger_boost: '搜刮达人',
  binocular_scout: '望远镜侦察',
  lighter_ready: '打火机备用',
  stinky: '臭臭的',
  dish_insight_1: '清蒸鲈鱼·洞察+1',
  dish_insight_minus1: '清蒸鲈鱼·洞察-1',
  dish_agility_1: '辣炒青菜·敏捷+1',
  dish_agility_minus1: '辣炒青菜·敏捷-1',
  dish_charm_1: '炖果·魅力+1',
  dish_charm_minus1: '炖果·魅力-1',
  dish_survival_1: '麦粥·生存+1',
  dish_survival_minus1: '麦粥·生存-1',
  dish_strength_1: '炖芜菁·力量+1',
  dish_strength_minus1: '炖芜菁·力量-1',
  dish_heal_1: '葫芦汤·医术+1',
  dish_heal_minus1: '葫芦汤·医术-1',
  dish_scout_1: '米饭·侦察+1',
  dish_scout_minus1: '米饭·侦察-1',
  dish_combat_1: '烧茄子·武斗+1',
  dish_combat_minus1: '烧茄子·武斗-1',
  dish_luck_1: '草莓酱·幸运+1',
  dish_luck_minus1: '草莓酱·幸运-1',
  dish_perception_1: '炖苹果·感知+1',
  dish_perception_minus1: '炖苹果·感知-1',
  dish_persuade_1: '糖拌西红柿·说服+1',
  dish_persuade_minus1: '糖拌西红柿·说服-1',
  warm_coat: '保暖外套',
  rain_coat: '防水外套',
  hike_shoes: '登山鞋',
  armed_sword: '佩剑',
  armor_light_buff: '轻甲',
  heal_patch: '伤药包扎',
  extreme_cold: '严寒',
  extreme_heat: '酷暑',
  extreme_hail: '冰雹',
  extreme_typhoon: '台风',
  extreme_rain: '暴雨',
  extreme_fog: '大雾',
  extreme_sand: '沙尘',
  extreme_storm: '雷暴',
  extreme_snow: '暴雪',
  extreme_drought: '干旱'
}

export function getBuffDisplayName(effectTag: string): string {
  return BUFF_DISPLAY_NAMES[effectTag] ?? effectTag
}
