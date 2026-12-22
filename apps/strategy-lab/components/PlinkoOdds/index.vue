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
      :href="PLINKO_CSV"
      download="plinko-slot-odds.csv"
      @click="track({ event: 'odds_csv_click', game: 'plinko' })"
    >
      {{ props.copy.download }}
    </a>
  </div>
  <section
    id="paytable"
    class="lab-card scroll-mt-24"
    :class="$style.audit"
    data-testid="plinko-audit"
  >
    <h3 class="text-title-xl">{{ copy.audit.heading }}</h3>
    <p class="text-body-sm text-plain-750">{{ copy.audit.description }}</p>
    <label class="flex min-w-0 flex-col gap-2 text-body-strong-sm">
      {{ copy.audit.input }}
      <textarea
        v-model="strip"
        class="w-full rounded-2xl border border-white/15 bg-white/5 p-3 text-body-md tabular-nums"
        rows="2"
        maxlength="512"
        autocomplete="off"
        spellcheck="false"
        :aria-invalid="!result"
        aria-describedby="plinko-audit-note"
        @input="trackOnce({ calculator: 'plinko_paytable', event: 'calculator_use' }, 'plinko_paytable')"
      ></textarea>
    </label>
    <div
      aria-live="polite"
      class="flex min-w-0 flex-col gap-2"
    >
      <LabStatTiles
        v-if="result"
        :items="stats"
        testid="plinko-audit-results"
      />
      <p
        id="plinko-audit-note"
        class="text-body-sm"
        :class="result ? 'text-plain-750' : 'text-danger-650'"
      >
        {{ result ? copy.audit.note : copy.audit.error }}
      </p>
      <p
        v-if="result && result.rtp > 1"
        class="text-body-strong-sm"
      >
        {{ copy.audit.warning }}
      </p>
    </div>
    <button
      class="lab-btn lab-btn--ghost lab-btn--sm justify-self-start"
      type="button"
      @click="strip = PLINKO_EXAMPLE"
    >
      {{ copy.audit.reset }}
    </button>
  </section>
</template>

<script setup lang="ts">
  import type { PlinkoOddsCopy } from '@/composables/page-content'

  import { auditPlinko, PLINKO_BOARDS as boards, PLINKO_CSV, PLINKO_EXAMPLE } from '@/utils/plinko-audit'

  const props = defineProps<{ copy: PlinkoOddsCopy }>()
  const { track, trackOnce } = useAnalytics()
  const { formatNumber, formatPercent } = useMarket()
  const strip = ref(PLINKO_EXAMPLE)
  const result = computed(() => auditPlinko(strip.value))
  const stats = computed(() => {
    const data = result.value
    if (!data) {
      return []
    }
    const labels = props.copy.audit
    return [
      { label: labels.rtp, value: formatPercent(data.rtp, 4) },
      { label: labels.profit, value: formatPercent(data.profit, 4) },
      { label: labels.tie, value: formatPercent(data.tie, 4) },
      { label: labels.loss, value: formatPercent(data.loss, 4) },
    ]
  })
</script>

<style module>
  .audit {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
    padding: 20px;
    overflow-wrap: anywhere;

    textarea {
      resize: vertical;
    }

    textarea:focus-visible {
      outline: 2px solid var(--lab-accent);
    }
  }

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
