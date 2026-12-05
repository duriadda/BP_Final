<script setup lang="ts">
/**
 * 기간별 수입·지출 집계 표.
 * 기준 버튼으로 전략(PeriodStrategy)만 바꾸고, 집계는 같은 groupByPeriod 함수가 한다.
 */
import { computed, ref } from 'vue'
import { PERIOD_STRATEGIES, periodStrategyOf, type PeriodId } from '@/domain/periodStrategy'
import type { Transaction } from '@/domain/transaction'
import { groupByPeriod } from '@/domain/transactionSummary'
import { formatWon } from '@/utils/formatWon'

const props = defineProps<{ transactions: Transaction[] }>()

const periodId = ref<PeriodId>('month')
const rows = computed(() => groupByPeriod(props.transactions, periodStrategyOf(periodId.value)))
</script>

<template>
  <section class="card">
    <div class="head">
      <h2>기간별 집계</h2>
      <div class="toggle" role="radiogroup" aria-label="집계 기준">
        <label v-for="s in PERIOD_STRATEGIES" :key="s.id" :class="{ active: periodId === s.id }">
          <input v-model="periodId" type="radio" name="period" :value="s.id" />
          {{ s.label }}
        </label>
      </div>
    </div>

    <p v-if="rows.length === 0" class="muted">
      집계할 거래가 없습니다. <RouterLink to="/transactions">거래 내역</RouterLink>에서 기록해주세요.
    </p>
    <div v-else class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>기간</th>
            <th class="num">거래 수</th>
            <th class="num">수입</th>
            <th class="num">지출</th>
            <th class="num">차액</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.key">
            <td>{{ row.label }}</td>
            <td class="num">{{ row.count }}건</td>
            <td class="num income">{{ formatWon(row.income) }}</td>
            <td class="num expense">{{ formatWon(row.expense) }}</td>
            <td class="num" :class="{ negative: row.balance < 0 }">{{ formatWon(row.balance) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="muted note">취소된 거래는 집계에서 제외합니다.</p>
  </section>
</template>

<style scoped>
.head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

h2 {
  margin: 0;
  font-size: 18px;
}

.toggle {
  display: flex;
  gap: 6px;
}

.toggle label {
  padding: 4px 12px;
  border: 1px solid var(--border);
  border-radius: 999px;
  cursor: pointer;
  font-size: 13px;
}

.toggle label.active {
  background: var(--primary);
  border-color: var(--primary);
  color: #fff;
}

.toggle input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.table-wrap {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}

th,
td {
  padding: 10px 8px;
  border-top: 1px solid var(--border);
  text-align: left;
  white-space: nowrap;
}

th {
  border-top: none;
  color: var(--muted);
  font-weight: 500;
  font-size: 13px;
}

.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.income {
  color: #1b7f3b;
}

.expense,
.negative {
  color: var(--danger);
}

.note {
  margin: 8px 0 0;
}
</style>
