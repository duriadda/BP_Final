<script setup lang="ts">
import { useRouter } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import { syncRouteWithAuth } from '@/router/authGuard'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
// 다른 탭에서 로그인·로그아웃해도 이 탭의 화면이 상태에 맞게 바뀌도록 한다
syncRouteWithAuth(useRouter(), () => auth.isLoggedIn)
</script>

<template>
  <AppHeader />
  <main class="container">
    <RouterView />
  </main>
</template>
