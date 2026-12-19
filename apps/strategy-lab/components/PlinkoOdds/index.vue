<template>
  <div
    class="lab-card"
    :class="$style.card"
  >
    <table
      :class="$style.table"
      class="text-body-sm mb:text-body-xs"
      :aria-label="props.copy.heading"
    >
      <thead>
        <tr>
          <th scope="col">{{ props.copy.rows }}</th>
          <th scope="col">{{ props.copy.centre }}</th>
          <th scope="col">{{ props.copy.edge }}</th>
          <th scope="col">{{ props.copy.either }}</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="board in boards"
          :key="board.rows"
        >
          <th scope="row">{{ board.rows }}</th>
          <td>{{ formatPercent(board.centre, 2) }}</td>
          <td>1 / {{ formatNumber(board.paths) }}</td>
          <td>1 / {{ formatNumber(board.paths / 2) }}</td>
        </tr>
      </tbody>
    </table>
    <a
      class="lab-btn lab-btn--ghost lab-btn--sm"
      :href="download"
      download="plinko-slot-odds.csv"
      @click="track({ event: 'odds_csv_click', game: 'plinko' })"
    >
      {{ props.copy.download }}
    </a>
  </div>
</template>

<script setup lang="ts">
  import type { PlinkoOddsCopy } from '@/composables/page-content'

  import { getPlinkoTable } from '@/utils/sim/games'

  const props = defineProps<{ copy: PlinkoOddsCopy }>()
  const { track } = useAnalytics()
  const { formatNumber, formatPercent } = useMarket()
  // Risk only changes multipliers. Use the calculator's exact slot probabilities for all three boards.
  const boards = ([8, 12, 16] as const).map((rows) => {
    const { probabilities } = getPlinkoTable(rows, 'medium')
    return { centre: probabilities[rows / 2] ?? 0, paths: 2 ** rows, probabilities, rows }
  })
  const csv = [
    'rows,slot_from_left_1_based,paths_to_slot,total_paths,probability',
    ...boards.flatMap(({ paths, probabilities, rows }) =>
      probabilities.map((p, i) => [rows, i + 1, p * paths, paths, p].join(',')),
    ),
  ].join('\r\n')
  const download = `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`
</script>

<style module>
  .card {
    display: grid;
    justify-items: start;
    gap: 16px;
    padding: 16px;
  }

  .table {
    width: 100%;
    border-collapse: collapse;
    color: var(--lab-text);
    font-variant-numeric: tabular-nums;

    th,
    td {
      padding: 12px 4px;
      border-bottom: 1px solid var(--lab-line-soft);
      text-align: center;
    }

    thead {
      color: var(--lab-muted);
    }
  }
</style>
