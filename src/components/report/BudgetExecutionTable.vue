<script setup lang="ts">
/** 지출 항목별 예산 대비 집행 현황 표. 집행률 막대 색으로 주의·초과를 구분한다. */
import { computed } from 'vue'
import type { ExecutionLevel, ExecutionReport } from '@/domain/budgetExecution'
import { formatWon } from '@/utils/formatWon'

const props = defineProps<{ report: ExecutionReport }>()

const LEVEL_LABEL: Record<ExecutionLevel, string> = {
  none: '',
  ok: '정상',
  warning: '주의',
  over: '초과',
}

function percent(rate: number | null): string {
  return rate === null ? '-' : `${Math.round(rate * 100)}%`
}

/** 막대 너비는 100%를 넘지 않게 자른다(초과는 색으로 표시). */
function barWidth(rate: number | null): string {
  return `${Math.min(rate ?? 0, 1) * 100}%`
}

const totalRate = computed(() =>
  props.report.totalBudget > 0 ? props.report.totalSpent / props.report.totalBudget : null,
)
const overCount = computed(() => props.report.rows.filter((r) => r.level === 'over').length)
</script>

<template>
  <section class="card">
    <div class="head">
      <h2>항목별 예산 집행</h2>
      <span class="muted">
        배정 {{ formatWon(report.totalBudget) }} 중 {{ formatWon(report.totalSpent) }} 집행 ({{ percent(totalRate) }})
      </span>
    </div>
    <p v-if="overCount > 0" class="error-text warn" role="status">예산을 넘긴 항목이 {{ overCount }}개 있습니다.</p>

    <p v-if="report.rows.length === 0" class="muted">
      지출 항목이 없습니다. <RouterLink to="/categories">예산 항목 관리</RouterLink>에서 추가해주세요.
    </p>
    <div v-else class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>항목</th>
            <th class="num">배정 예산</th>
            <th class="num">집행액</th>
            <th class="num">잔여</th>
            <th class="rate-col">집행률</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in report.rows" :key="row.category.id" :class="row.level">
            <td>
              {{ row.category.name }}
              <span v-if="row.category.archived" class="muted">(보관됨)</span>
            </td>
            <td class="num">{{ formatWon(row.budget) }}</td>
            <td class="num">{{ formatWon(row.spent) }}</td>
            <td class="num remaining">{{ formatWon(row.remaining) }}</td>
            <td class="rate-col">
              <div class="rate">
                <div class="bar" role="presentation"><div class="fill" :style="{ width: barWidth(row.rate) }" /></div>
                <span class="pct">{{ percent(row.rate) }}</span>
                <span v-if="LEVEL_LABEL[row.level]" :class="['tag', row.level]">{{ LEVEL_LABEL[row.level] }}</span>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 8px;
}

h2 {
  margin: 0;
  font-size: 18px;
}

.warn {
  margin-bottom: 8px;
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

tr.over .remaining {
  color: var(--danger);
}

.rate-col {
  width: 40%;
  min-width: 200px;
}

.rate {
  display: flex;
  align-items: center;
  gap: 8px;
}

.bar {
  flex: 1;
  height: 8px;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 999px;
  overflow: hidden;
}

.fill {
  height: 100%;
  background: var(--primary);
}

tr.warning .fill {
  background: #e0a100;
}

tr.over .fill {
  background: var(--danger);
}

.pct {
  width: 44px;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.tag {
  font-size: 12px;
  padding: 1px 6px;
  border-radius: 999px;
  border: 1px solid var(--border);
}

.tag.warning {
  background: #fff7e0;
  border-color: #f0d68a;
}

.tag.over {
  background: #fdecec;
  border-color: #f2b8b8;
  color: var(--danger);
}
</style>
