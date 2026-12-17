<template>
  <div
    :class="$style.root"
    data-testid="odds-table"
  >
    <!-- The description sits above the scrolling table, not in a caption: a caption is as wide as the table and
         would scroll out of view on a phone. -->
    <p
      :id="descriptionId"
      class="text-body-xs"
      :class="$style.description"
    >
      {{
        mode === 'mines'
          ? `5×5 · ${t('Chance')} (p) · ${t('Model payout')} = ${rtpLabel} / p · ${t('Break-even payout')} = 1 / p`
          : t(
              'Chance to reach each cash-out in the %s model at RTP %s. One round: RTP ÷ N. Rounds are independent, so a streak multiplies the chance.',
              [primary.title, rtpLabel],
            )
      }}
    </p>
    <div :class="$style.scroll">
      <table
        v-if="mode === 'mines'"
        :class="$style.table"
        :aria-describedby="descriptionId"
        data-testid="odds-table-mines"
      >
        <thead class="text-body-strong-xs">
          <tr>
            <th
              rowspan="2"
              scope="col"
            >
              {{ t('Tiles opened') }}
            </th>
            <th
              :colspan="MINES_TABLE_MINES.length"
              scope="colgroup"
              :class="$style.group"
            >
              {{ t('Mines on the board') }}
            </th>
          </tr>
          <tr>
            <th
              v-for="count in MINES_TABLE_MINES"
              :key="count"
              scope="col"
            >
              {{ count }}
            </th>
          </tr>
        </thead>
        <tbody class="text-body-sm mb:text-body-xs">
          <tr
            v-for="row in minesRows"
            :key="row.tiles"
          >
            <th scope="row">{{ row.tiles }}</th>
            <td
              v-for="(cell, index) in row.cells"
              :key="index"
            >
              <template v-if="cell">
                <strong>{{ cell.chance }}</strong>
                <span
                  class="text-body-2xs"
                  :title="t('Model payout')"
                >
                  <span class="sr-only">{{ t('Model payout') }}</span>
                  {{ cell.payout }}
                </span>
                <span
                  class="text-body-2xs"
                  :title="t('Break-even payout')"
                >
                  <span class="sr-only">{{ t('Break-even payout') }}</span>
                  {{ cell.breakEven }}
                </span>
              </template>
              <span
                v-else
                class="text-body-2xs"
              >
                —
              </span>
            </td>
          </tr>
        </tbody>
      </table>

      <table
        v-else
        :class="$style.table"
        :aria-describedby="descriptionId"
        data-testid="odds-table-cashout"
      >
        <thead class="text-body-strong-xs">
          <tr>
            <th scope="col">{{ t('Cash-out') }}</th>
            <th scope="col">{{ t('One round') }}</th>
            <th scope="col">{{ t('%s rounds in a row', [CASHOUT_STREAK]) }}</th>
            <th scope="col">{{ t('At least once in %s rounds', [CASHOUT_WINDOW]) }}</th>
            <th
              v-for="other in others"
              :key="other.rtp"
              scope="col"
              data-testid="odds-table-version"
            >
              {{ other.label }}
            </th>
          </tr>
        </thead>
        <tbody class="text-body-sm">
          <tr
            v-for="row in cashoutRows"
            :key="row.multiplier"
          >
            <th scope="row">×{{ row.multiplier }}</th>
            <td>
              <strong>{{ row.chance }}</strong>
            </td>
            <td>{{ row.streak }}</td>
            <td>{{ row.inWindow }}</td>
            <td
              v-for="(chance, index) in row.others"
              :key="index"
            >
              {{ chance }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
  // The odds of a game as one printable table, in the server HTML: crash-type games by cash-out, Mines by mines and
  // tiles. Every cell is a closed formula of the model (utils/sim/tables.ts), named with its RTP in the description above it.
  import { getPrimary, LAB_GAMES, type LabGameId } from '@/data/lab'
  import { getPercentDigits } from '@/utils/format'
  import {
    CASHOUT_STREAK,
    CASHOUT_WINDOW,
    getCashoutTable,
    getMinesTable,
    MINES_TABLE_MINES,
  } from '@/utils/sim/tables'

  const props = defineProps<{ game: LabGameId }>()

  const { t } = useLocale()
  const { formatNumber, formatPercent } = useMarket()

  /** 0.01%: rarer outcomes are printed as "1 in N", surer ones as "> 99.99%". */
  const RARE = 0.0001

  const primary = getPrimary(LAB_GAMES[props.game])
  const mode = props.game === 'mines' ? 'mines' : 'cashout'
  const rtpLabel = computed(() => formatPercent(primary.rtp, 1))
  const descriptionId = `odds-table-${props.game}`

  /**
   * A share as the table prints it. Below 0.01% it reads "1 in N" (10 mines and 15 tiles is 1 in 3,268,760, not 0%);
   * above 99.99% it reads "> 99.99%" (×1.1 at least once in 10 rounds is not a sure thing).
   */
  function percent(value: number): string {
    if (value > 0 && value < RARE) {
      return t('1 in %s', [formatNumber(Math.round(1 / value))])
    }
    if (value > 1 - RARE && value < 1) {
      return `>\u00A0${formatPercent(1 - RARE, 2)}`
    }
    return formatPercent(value, getPercentDigits(Math.min(value, 1 - value)))
  }

  const minesRows = computed(() =>
    getMinesTable(primary.rtp).map((row) => ({
      cells: row.cells.map((cell) =>
        cell
          ? {
              breakEven: `×${formatNumber(1 / cell.chance, cell.chance <= 0.01 ? 0 : 2)}`,
              chance: percent(cell.chance),
              payout: `×${formatNumber(cell.payout, cell.payout >= 100 ? 0 : 2)}`,
            }
          : undefined,
      ),
      tiles: row.tiles,
    })),
  )

  /**
   * The same cash-out in the other versions of the mechanic, one column per other RTP (Crash 99% against Aviator and
   * Space XY at 97%; Aviator 97% against Aviaspin 99%): the RTP comparison without a second table.
   */
  const others = computed(() => {
    const titles = new Map<number, string[]>()
    for (const version of LAB_GAMES[props.game].versions) {
      if (version.rtp !== primary.rtp) {
        titles.set(version.rtp, [...(titles.get(version.rtp) ?? []), version.title])
      }
    }
    return [...titles].map(([rtp, names]) => ({
      label: t('One round in %s, RTP %s', [names.join(', '), formatPercent(rtp, 1)]),
      rows: getCashoutTable(rtp),
      rtp,
    }))
  })

  const cashoutRows = computed(() =>
    getCashoutTable(primary.rtp).map((row, index) => ({
      chance: percent(row.chance),
      inWindow: percent(row.inWindow),
      multiplier: formatNumber(row.multiplier, 1),
      others: others.value.map((other) => percent(other.rows[index]?.chance ?? 0)),
      streak: percent(row.streak),
    })),
  )
</script>

<style module>
  .root {
    display: grid;
    gap: 12px;
    max-width: 860px;
  }

  .description {
    color: var(--lab-muted);
  }

  /* On a phone the Mines table may be wider than the screen: it scrolls inside, the tile count stays in view. */
  .scroll {
    overflow-x: auto;
    overscroll-behavior-x: contain;
  }

  .table {
    width: 100%;
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;

    th,
    td {
      padding: 8px 10px;
      border-bottom: 1px solid var(--lab-line-soft);
      text-align: right;
      vertical-align: top;

      @media (max-width: 600px) {
        padding: 7px 6px;
      }
    }

    /* Headers wrap to fit a phone; a share keeps its digits and sign together (no-break spaces in the formats). */
    thead th {
      color: var(--lab-muted);
      vertical-align: bottom;
    }

    /* The first column (tiles or cash-out) stays in view while a wide table scrolls; it sits on the page tone. */
    tbody th,
    thead tr:first-child th:first-child {
      position: sticky;
      left: 0;
      background: var(--lab-base);
      text-align: left;
      white-space: normal;
    }

    tbody th {
      color: var(--lab-text);
    }

    td {
      color: var(--lab-muted);
    }

    td strong {
      display: block;
      color: var(--lab-text);
      font-weight: inherit;
    }

    td span {
      display: block;
      color: var(--lab-faint);
    }

    .group {
      text-align: center;
    }
  }
</style>
