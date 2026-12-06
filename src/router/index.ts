import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { resolveAuthRedirect } from './authGuard'

declare module 'vue-router' {
  interface RouteMeta {
    /** true: 로그인한 사용자만 접근 / false: 로그아웃 상태에서만 접근(로그인 화면 등) */
    requiresAuth?: boolean
    guestOnly?: boolean
  }
}

const router = createRouter({
  // history 모드: JCloud nginx 에서 모든 경로를 index.html 로 넘기도록 설정해야 새로고침이 동작한다
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/HomeView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/categories',
      name: 'categories',
      component: () => import('@/views/CategoriesView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/transactions',
      name: 'transactions',
      component: () => import('@/views/TransactionsView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/report',
      name: 'report',
      component: () => import('@/views/ReportView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { guestOnly: true },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/NotFoundView.vue'),
    },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await auth.waitUntilReady()
  // 판정 규칙은 다른 탭의 로그인 상태 변화를 반영할 때(App.vue)와 같은 함수를 쓴다
  return resolveAuthRedirect(to, auth.isLoggedIn) ?? true
})

export default router
