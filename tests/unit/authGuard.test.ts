import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, ref } from 'vue'
import { createMemoryHistory, createRouter, type RouteMeta, type Router } from 'vue-router'
import { flushPromises } from '@vue/test-utils'
import { resolveAuthRedirect, safeRedirectPath, syncRouteWithAuth } from '@/router/authGuard'

const Empty = defineComponent({ render: () => null })

function createTestRouter(): Router {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: Empty, meta: { requiresAuth: true } },
      { path: '/transactions', name: 'transactions', component: Empty, meta: { requiresAuth: true } },
      { path: '/report', name: 'report', component: Empty, meta: { requiresAuth: true } },
      { path: '/login', name: 'login', component: Empty, meta: { guestOnly: true } },
      { path: '/:pathMatch(.*)*', name: 'not-found', component: Empty },
    ],
  })
}

describe('safeRedirectPath', () => {
  it('앱 내부 경로는 그대로 돌려준다', () => {
    expect(safeRedirectPath('/transactions')).toBe('/transactions')
    expect(safeRedirectPath('/report?period=semester')).toBe('/report?period=semester')
  })

  it('외부 주소·형식이 다른 값은 홈으로 바꾼다', () => {
    expect(safeRedirectPath('https://evil.example')).toBe('/')
    expect(safeRedirectPath('//evil.example')).toBe('/')
    expect(safeRedirectPath(['/transactions'])).toBe('/')
    expect(safeRedirectPath(undefined)).toBe('/')
  })
})

describe('resolveAuthRedirect', () => {
  const page = (meta: RouteMeta, fullPath: string, query: Record<string, string> = {}) => ({
    meta,
    fullPath,
    query,
  })

  it('로그인이 필요한 화면에 로그아웃 상태로 오면 원래 경로를 담아 로그인 화면으로 보낸다', () => {
    expect(resolveAuthRedirect(page({ requiresAuth: true }, '/transactions'), false)).toEqual({
      name: 'login',
      query: { redirect: '/transactions' },
    })
  })

  it('로그인 화면에 로그인 상태로 오면 redirect 경로로, 없으면 홈으로 보낸다', () => {
    expect(
      resolveAuthRedirect(page({ guestOnly: true }, '/login?redirect=/report', { redirect: '/report' }), true),
    ).toBe('/report')
    expect(resolveAuthRedirect(page({ guestOnly: true }, '/login'), true)).toBe('/')
  })

  it('상태에 맞는 화면이면 머물게 한다', () => {
    expect(resolveAuthRedirect(page({ requiresAuth: true }, '/transactions'), true)).toBeNull()
    expect(resolveAuthRedirect(page({ guestOnly: true }, '/login'), false)).toBeNull()
    expect(resolveAuthRedirect(page({}, '/nope'), false)).toBeNull()
  })
})

describe('syncRouteWithAuth (다른 탭의 로그인 상태 변화)', () => {
  let stop: (() => void) | undefined
  afterEach(() => stop?.())

  it('거래 화면을 보던 중 다른 탭에서 로그아웃하면 로그인 화면으로 옮긴다', async () => {
    const router = createTestRouter()
    const loggedIn = ref(true)
    await router.push('/transactions')
    stop = syncRouteWithAuth(router, loggedIn)

    loggedIn.value = false
    await flushPromises()

    expect(router.currentRoute.value.name).toBe('login')
    expect(router.currentRoute.value.query.redirect).toBe('/transactions')
  })

  it('로그인 화면에 있던 중 다른 탭에서 로그인하면 redirect 경로로 옮긴다', async () => {
    const router = createTestRouter()
    const loggedIn = ref(false)
    await router.push('/login?redirect=/report')
    stop = syncRouteWithAuth(router, loggedIn)

    loggedIn.value = true
    await flushPromises()

    expect(router.currentRoute.value.fullPath).toBe('/report')
  })

  it('로그인 상태와 상관없는 화면은 그대로 둔다', async () => {
    const router = createTestRouter()
    const loggedIn = ref(true)
    await router.push('/nope')
    stop = syncRouteWithAuth(router, loggedIn)

    loggedIn.value = false
    await flushPromises()

    expect(router.currentRoute.value.fullPath).toBe('/nope')
  })
})
