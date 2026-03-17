<template>
  <div class="create-screen">
    <h1 class="screen-title">创建角色</h1>
    <p class="hint">末世将至，剑网三系统已绑定。请设定你的身份。</p>
    <div class="form">
      <label>姓名</label>
      <input v-model="name" type="text" placeholder="输入姓名" maxlength="12" />
      <label>体型</label>
      <div class="option-grid">
        <button
          v-for="bt in bodyTypes"
          :key="bt.id"
          class="option-btn"
          :class="{ active: profile.bodyTypeId === bt.id }"
          @click="profile.bodyTypeId = bt.id"
        >
          {{ bt.name }}
          <span class="desc">{{ bt.description }}</span>
        </button>
      </div>
      <label>门派</label>
      <div class="option-grid factions">
        <button
          v-for="f in factions"
          :key="f.id"
          class="option-btn"
          :class="{ active: profile.factionId === f.id }"
          @click="profile.factionId = f.id"
        >
          {{ f.name }}
          <span class="desc">{{ f.description }}</span>
        </button>
      </div>
      <button class="jx3-btn-primary btn-start" :disabled="!canStart" @click="startGame">开始游戏</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, computed } from 'vue'
import { useRouter } from 'vue-router'
import { setProfile, addInventoryItem } from '@/state/gameState'
import bodyTypesData from '@/../data/bodyTypes.json'
import factionsData from '@/../data/factions.json'

const router = useRouter()
const bodyTypes = bodyTypesData as { id: string; name: string; description: string }[]
const factions = factionsData as { id: string; name: string; description: string }[]

const name = computed({
  get: () => profile.name,
  set: (v: string) => { profile.name = v }
})

const profile = reactive({
  name: '',
  bodyTypeId: bodyTypes[0]?.id ?? '',
  factionId: factions[0]?.id ?? ''
})

const canStart = computed(() => profile.name.trim().length > 0 && profile.bodyTypeId && profile.factionId)

function startGame() {
  if (!canStart.value) return
  setProfile({
    name: profile.name.trim(),
    bodyTypeId: profile.bodyTypeId,
    factionId: profile.factionId
  })
  addInventoryItem('special_system_token', 1)
  addInventoryItem('food_bread', 5)
  addInventoryItem('water', 5)
  router.push({ name: 'EventView', query: { eventId: 'event_intro' } })
}
</script>

<style scoped>
.create-screen {
  min-height: 100vh;
  padding: 1.5rem;
  max-width: 600px;
  margin: 0 auto;
}
.screen-title { font-family: 'ZCOOL XiaoWei', serif; margin: 0 0 0.5rem; color: var(--jx3-gold); }
.hint { color: var(--jx3-text-dim); margin-bottom: 1.5rem; }
.form { display: flex; flex-direction: column; gap: 1rem; }
.form label { font-weight: 600; color: var(--jx3-text); }
.form input {
  padding: 0.6rem;
  font-size: 1rem;
  background: var(--jx3-bg-mid);
  border: 1px solid var(--jx3-border);
  border-radius: 6px;
  color: var(--jx3-text);
  font-family: inherit;
}
.option-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.5rem;
}
.option-grid.factions { grid-template-columns: repeat(2, 1fr); }
.option-btn {
  padding: 0.6rem;
  text-align: left;
  background: var(--jx3-bg-mid);
  border: 1px solid var(--jx3-border);
  border-radius: 6px;
  color: var(--jx3-text);
  cursor: pointer;
  font-family: inherit;
  transition: border-color 0.2s, background 0.2s;
}
.option-btn .desc { display: block; font-size: 0.8rem; color: var(--jx3-text-dim); margin-top: 0.2rem; }
.option-btn.active { border-color: var(--jx3-gold); background: var(--jx3-gold-dim); }
.btn-start { padding: 0.75rem; font-size: 1rem; margin-top: 0.5rem; width: 100%; }
</style>
