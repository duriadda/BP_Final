<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
</script>

<template>
  <section class="card">
    <h1>환영합니다, {{ auth.displayName }}님</h1>
    <p>학생회 예산을 관리합니다. 먼저 수입·지출 예산 항목을 정해주세요.</p>
    <RouterLink to="/categories" class="btn">예산 항목 관리로 이동</RouterLink>
    <p class="muted">UID: {{ auth.user?.uid }}</p>
  </section>
</template>
