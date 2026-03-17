import { createRouter, createWebHashHistory } from 'vue-router'
import { startAmbient } from '@/systems/sound'
import { gameState } from '@/state/gameState'

const routes = [
  { path: '/', name: 'Title', component: () => import('@/screens/TitleScreen.vue'), meta: { title: '剑网三·末世重生' } },
  { path: '/create', name: 'CreateCharacter', component: () => import('@/screens/CreateCharacter.vue'), meta: { title: '创建角色' } },
  { path: '/daily', name: 'DailyFlow', component: () => import('@/screens/DailyFlow.vue'), meta: { title: '每日' } },
  { path: '/event', name: 'EventView', component: () => import('@/screens/EventView.vue'), meta: { title: '事件' } },
  { path: '/home', name: 'HomeView', component: () => import('@/screens/HomeView.vue'), meta: { title: '家园' } },
  { path: '/fishing', name: 'FishingView', component: () => import('@/screens/FishingView.vue'), meta: { title: '家园钓鱼' } },
  { path: '/social', name: 'SocialView', component: () => import('@/screens/SocialView.vue'), meta: { title: '社交' } },
  { path: '/inventory', name: 'InventoryView', component: () => import('@/screens/InventoryView.vue'), meta: { title: '背包' } },
  { path: '/achievements', name: 'AchievementsView', component: () => import('@/screens/AchievementsView.vue'), meta: { title: '成就' } },
  { path: '/attributes', name: 'AttributesView', component: () => import('@/screens/AttributesView.vue'), meta: { title: '人物属性' } },
  { path: '/toilet-log', name: 'ToiletLogView', component: () => import('@/screens/ToiletLogView.vue'), meta: { title: '厕所日志' } }
]

export const router = createRouter({
  history: createWebHashHistory(),
  routes
})

const ROUTE_TO_SCENE: Record<string, string> = {
  Title: 'title',
  CreateCharacter: 'create',
  DailyFlow: 'daily',
  EventView: 'event',
  HomeView: 'home',
  FishingView: 'fishing',
  SocialView: 'social',
  InventoryView: 'inventory',
  AchievementsView: 'achievements',
  AttributesView: 'attributes',
  ToiletLogView: 'home'
}

const SOCIAL_EVENT_IDS = new Set([
  'event_gift',
  'event_invite_party',
  'event_meet_merchant',
  'event_hexian_hub',
  'event_baique_hub',
  'event_jiangtang_hub',
  'event_muqingrou_hub',
  'event_kangyanbie_hub',
  'event_yuejiahe_hub',
  'event_fangziyou_hub',
  'event_duanfangxun_hub',
  'event_duanyan_hub'
])

function isSocialEventId(eventId: string): boolean {
  return SOCIAL_EVENT_IDS.has(eventId) || eventId.endsWith('_hub')
}

function getAmbientOptionsForRoute(route: { name?: string; query?: Record<string, unknown> }): { sceneId: string; preApocalypse: boolean } {
  let sceneId = ROUTE_TO_SCENE[route.name as string] ?? 'daily'
  const eventId = (route.query?.eventId as string) || ''
  if (route.name === 'EventView' && isSocialEventId(eventId)) sceneId = 'social'
  const day = gameState.value?.day ?? -3
  const preApocalypse =
    route.name === 'Title' ||
    route.name === 'CreateCharacter' ||
    ((route.name === 'DailyFlow' || route.name === 'EventView') && day < 0)
  return { sceneId, preApocalypse }
}

export function startAmbientForCurrentRoute(): void {
  const opts = getAmbientOptionsForRoute(router.currentRoute.value)
  startAmbient(opts.sceneId, { preApocalypse: opts.preApocalypse })
}

router.afterEach((to) => {
  const t = to.meta?.title as string
  if (t) document.title = t + ' - 剑网三·末世重生'
  const opts = getAmbientOptionsForRoute(to)
  startAmbient(opts.sceneId, { preApocalypse: opts.preApocalypse })
})
