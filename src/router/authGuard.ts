import { watch, type WatchSource } from 'vue'
import type { RouteLocationNormalizedLoaded, RouteLocationRaw, Router } from 'vue-router'

/** 로그인 후 돌아갈 경로. 외부 사이트로 이동하지 않도록 앱 내부 경로만 허용하고, 아니면 홈으로 보낸다. */
export function safeRedirectPath(redirect: unknown): string {
  return typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')
    ? redirect
    : '/'
}

type GuardTarget = Pick<RouteLocationNormalizedLoaded, 'meta' | 'fullPath' | 'query'>

/**
 * 로그인 여부에 따라 이 화면에 머물 수 없으면 옮겨갈 위치를, 머물러도 되면 null 을 돌려준다.
 * - 로그인이 필요한 화면인데 로그아웃 상태 → 로그인 화면 (원래 경로를 redirect 로 넘긴다)
 * - 로그인 화면인데 이미 로그인 상태 → redirect 경로 또는 홈
 */
export function resolveAuthRedirect(to: GuardTarget, isLoggedIn: boolean): RouteLocationRaw | null {
  if (to.meta.requiresAuth && !isLoggedIn) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.meta.guestOnly && isLoggedIn) {
    return safeRedirectPath(to.query.redirect)
  }
  return null
}

/**
 * 라우터 가드는 화면을 옮길 때만 실행된다. 그래서 다른 탭에서 로그인·로그아웃해
 * Firebase 가 이 탭에 상태 변화를 알려줘도 지금 화면은 그대로 남는다.
 * 로그인 상태가 바뀔 때마다 현재 화면을 같은 규칙으로 다시 판정해 맞춰준다.
 * 컴포넌트 setup 안에서 부르면 컴포넌트가 사라질 때 감시도 함께 멈춘다.
 */
export function syncRouteWithAuth(router: Router, isLoggedIn: WatchSource<boolean>): () => void {
  return watch(isLoggedIn, (loggedIn) => {
    const target = resolveAuthRedirect(router.currentRoute.value, loggedIn)
    if (target) void router.replace(target)
  })
}
