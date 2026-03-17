<template>
  <div class="inventory-screen">
    <h1 class="screen-title">背包</h1>
    <div class="state-ref">{{ gameState.inventory.length }}</div>
    <div v-if="groupedInventory.length === 0" class="empty">背包为空</div>
    <div v-else class="item-list">
      <section v-for="group in groupedInventory" :key="group.categoryKey" class="category">
        <h2 class="category-title jx3-heading">{{ group.categoryLabel }}</h2>
        <div v-for="entry in group.entries" :key="entry.itemId" class="item-row jx3-panel">
          <div class="item-main">
            <span class="name">{{ entry.name }}</span>
            <span class="count">× {{ entry.count }}</span>
          </div>
          <p v-if="entry.description" class="item-desc">{{ entry.description }}</p>
          <p v-if="entry.homeHint" class="item-hint">{{ entry.homeHint }}</p>
          <button
            v-if="entry.usable && entry.count > 0"
            class="btn-use"
            @click="onUseItem(entry.itemId)"
          >
            使用
          </button>
        </div>
      </section>
    </div>
    <button class="jx3-btn back" @click="$router.push('/daily')">返回</button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { gameState } from '@/state/gameState'
import itemsData from '@/../data/items.json'
import type { ItemDef } from '@/types'
import { canUseItem, useItem } from '@/systems/itemUse'

const router = useRouter()

const itemsMap = new Map<string, ItemDef>()
;(itemsData as ItemDef[]).forEach(i => itemsMap.set(i.id, i))

function getCategoryKey(type: ItemDef['type']): string {
  if (type === 'weapon' || type === 'armor') return 'equip'
  return type
}

/** 家园相关用途说明（种子、花、菜、鱼饵、鱼苗等） */
function getHomeHint(itemId: string, type: ItemDef['type']): string {
  if (type === 'seed') return '可在家园农田种植。'
  if (itemId.startsWith('flower_')) return '可卖给六爷换金，或用于制作香膏。'
  if (itemId.startsWith('veg_')) return '可自用抵每日消耗，或卖给六爷换金。'
  if (itemId.startsWith('fruit_')) return '可自用抵每日消耗，或卖给六爷换金。'
  if (itemId === 'fish_meat') return '可自用抵每日消耗，或卖给六爷换金。'
  if (itemId === 'bait_basic') return '可用于家园钓鱼。'
  if (itemId === 'fish_fry') return '可放入家园水池养鱼。'
  if (itemId === 'home_chest') return '打开可获得种子或鱼饵等。'
  if (itemId.startsWith('perfume_') || itemId.startsWith('wine_')) return '使用后可获得临时增益。'
  return ''
}

const groupedInventory = computed(() => {
  const inv = gameState.value.inventory
  const order = ['food', 'water', 'medicine', 'material', 'seed', 'equip', 'special']
  const labelByKey: Record<string, string> = {
    food: '食物',
    water: '饮水',
    medicine: '药品',
    material: '材料',
    seed: '种子',
    equip: '装备',
    special: '其它'
  }
  const groups: Map<string, { itemId: string; name: string; count: number; description: string; homeHint: string; usable: boolean }[]> = new Map()
  for (const key of order) groups.set(key, [])

  for (const { itemId, count } of inv) {
    const def = itemsMap.get(itemId)
    const categoryKey = def ? getCategoryKey(def.type) : 'special'
    if (!groups.has(categoryKey)) groups.set(categoryKey, [])
    const list = groups.get(categoryKey)!
    list.push({
      itemId,
      name: def?.name ?? itemId,
      count,
      description: def?.description ?? '',
      homeHint: def ? getHomeHint(itemId, def.type) : '',
      usable: canUseItem(itemId)
    })
  }

  return order
    .filter(k => (groups.get(k)?.length ?? 0) > 0)
    .map(categoryKey => ({
      categoryKey,
      categoryLabel: labelByKey[categoryKey] ?? categoryKey,
      entries: groups.get(categoryKey)!.sort((a, b) => a.name.localeCompare(b.name))
    }))
})

function onUseItem(itemId: string) {
  const result = useItem(itemId)
  if (!result.success) {
    window.alert(result.error ?? '这个物品现在无法使用。')
    return
  }
  if (result.hintMessage && !result.nextEventId) {
    window.alert(result.hintMessage)
    return
  }
  if (result.nextEventId) {
    router.push({ path: '/event', query: { eventId: result.nextEventId } })
  }
}
</script>

<style scoped>
.inventory-screen { min-height: 100vh; padding: 1rem; max-width: 520px; margin: 0 auto; }
.screen-title { font-family: 'ZCOOL XiaoWei', serif; color: var(--jx3-gold); margin-bottom: 1rem; }
.state-ref { position: absolute; left: -9999px; }
.item-list { display: flex; flex-direction: column; gap: 1rem; margin-bottom: 1rem; }
.category { display: flex; flex-direction: column; gap: 0.5rem; }
.category-title { font-size: 0.95rem; margin: 0 0 0.25rem 0; padding-bottom: 0.2rem; }
.item-row { padding: 0.6rem; display: flex; flex-direction: column; gap: 0.25rem; }
.item-main { display: flex; justify-content: space-between; align-items: center; color: var(--jx3-text); }
.name { font-weight: 500; }
.count { color: var(--jx3-text-dim); }
.item-desc { font-size: 0.85rem; color: var(--jx3-text-dim); margin: 0; }
.item-hint { font-size: 0.8rem; color: var(--jx3-gold-dim); margin: 0; }
.empty { color: var(--jx3-text-dim); margin-bottom: 1rem; }
.jx3-btn.back { width: 100%; }
.btn-use {
  align-self: flex-end;
  margin-top: 0.2rem;
  padding: 0.3rem 0.75rem;
  font-size: 0.85rem;
  border-radius: 4px;
  border: 1px solid var(--jx3-border);
  background: transparent;
  color: var(--jx3-gold);
  cursor: pointer;
  font-family: inherit;
}
.btn-use:hover { background: var(--jx3-gold-dim); }
</style>
