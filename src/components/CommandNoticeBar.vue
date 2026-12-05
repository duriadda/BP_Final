<script setup lang="ts">
/**
 * 커맨드 실행 결과 안내 줄. 되돌릴 수 있으면 되돌리기 버튼을 함께 보여준다.
 * 안내가 나타나고 사라질 때 아래 목록이 밀리지 않도록 자리를 항상 차지한다.
 */
import type { CommandNotice } from '@/composables/useCommandRunner'

defineProps<{
  notice: CommandNotice | null
  canUndo: boolean
}>()

defineEmits<{ undo: [] }>()
</script>

<template>
  <div class="notice-bar">
    <p
      :class="notice?.kind === 'error' ? 'error-text' : 'success-text'"
      :role="notice?.kind === 'error' ? 'alert' : 'status'"
    >
      {{ notice?.text }}
    </p>
    <button v-if="notice && canUndo" type="button" class="link-undo" @click="$emit('undo')">되돌리기</button>
  </div>
</template>

<style scoped>
.notice-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 20px;
  line-height: 20px;
}

.link-undo {
  background: none;
  border: none;
  padding: 0;
  color: var(--primary);
  font-size: 14px;
  text-decoration: underline;
  cursor: pointer;
}
</style>
