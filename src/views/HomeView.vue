<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
</script>

<template>
  <section class="card">
    <h1>환영합니다, {{ auth.displayName }}님</h1>
    <p>학생회 예산을 관리합니다. 수입·지출 예산 항목을 정한 뒤 거래를 기록하세요.</p>
    <div class="links">
      <RouterLink to="/transactions" class="btn">거래 내역</RouterLink>
      <RouterLink to="/report" class="btn btn-secondary">예산 현황</RouterLink>
      <RouterLink to="/categories" class="btn btn-secondary">예산 항목 관리</RouterLink>
    </div>
    <p class="muted">UID: {{ auth.user?.uid }}</p>
  </section>
</template>

<style scoped>
.links {
  display: flex;
  gap: 8px;
}
</style>
