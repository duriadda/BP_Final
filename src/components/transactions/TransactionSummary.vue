<script setup lang="ts">
/** 수입·지출 합계와 잔액. 취소된 거래는 포함하지 않는다. */
import type { TransactionTotals } from '@/domain/transactionSummary'
import { formatWon } from '@/utils/formatWon'

defineProps<{ totals: TransactionTotals }>()
</script>

<template>
  <div class="summary">
    <div class="card stat">
      <span class="muted">수입 합계</span>
      <strong class="income">{{ formatWon(totals.income) }}</strong>
    </div>
    <div class="card stat">
      <span class="muted">지출 합계</span>
      <strong class="expense">{{ formatWon(totals.expense) }}</strong>
    </div>
    <div class="card stat">
      <span class="muted">잔액</span>
      <strong :class="{ negative: totals.balance < 0 }">{{ formatWon(totals.balance) }}</strong>
    </div>
  </div>
</template>

<style scoped>
.summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
}

.stat {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 16px 20px;
}

strong {
  font-size: 20px;
  font-variant-numeric: tabular-nums;
}

.income {
  color: #1b7f3b;
}

.expense,
.negative {
  color: var(--danger);
}
</style>
