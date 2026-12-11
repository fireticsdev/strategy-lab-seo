<template>
  <section
    :class="$style.root"
    data-testid="chance-calculator"
  >
    <p class="text-body-xs">{{ formula }}</p>

    <div
      v-if="mode === 'multiplier'"
      :class="$style.inputs"
    >
      <LabNumberField
        v-model="multiplier"
        :label="t('Cash out at, ×')"
        :min="1.01"
        :max="1000"
        :step="0.1"
        testid="chance-multiplier"
      />
      <LabNumberField
        v-model="streak"
        :label="t('Rounds in a row')"
        :min="1"
        :max="50"
        integer
        testid="chance-streak"
      />
    </div>
    <div
      v-else-if="mode === 'mines'"
      :class="$style.inputs"
    >
      <LabNumberField
        v-model="mines"
        :label="t('Mines on the board')"
        :min="1"
        :max="24"
        integer
        testid="chance-mines"
      />
      <LabNumberField
        v-model="tiles"
        :label="t('Tiles to open')"
        :min="1"
        :max="25 - mines"
        integer
        testid="chance-tiles"
      />
    </div>
    <div
      v-else-if="mode === 'plinko'"
      :class="$style.chips"
    >
      <LabChoiceChips
        v-model="rows"
        :label="t('Rows')"
        :options="rowOptions"
        testid="chance-rows"
      />
      <LabChoiceChips
        v-model="risk"
        :label="t('Risk')"
        :options="riskOptions"
        testid="chance-risk"
      />
    </div>

    <ul
      v-if="mode !== 'plinko'"
      :class="$style.results"
      aria-live="polite"
    >
      <li
        v-for="item in results"
        :key="item.label"
      >
        <strong class="text-display-xs">{{ item.value }}</strong>
        <span class="text-body-xs">{{ item.label }}</span>
      </li>
    </ul>

    <div
      v-else
      :class="$style.board"
      :style="{ '--slots': plinko.multipliers.length }"
      :data-dense="rows > 12 || undefined"
      role="img"
      :aria-label="t('Plinko payouts by slot, %s rows', [rows])"
    >
      <div
        v-for="(slot, index) in plinko.multipliers"
        :key="index"
        :class="$style.slot"
      >
        <span
          :class="$style.slotBar"
          :style="{ height: `${Math.max(4, ((plinko.probabilities[index] ?? 0) / plinkoMax) * 100)}%` }"
        ></span>
        <span
          class="text-body-2xs"
          :data-win="slot > 1 || undefined"
        >
          {{ formatNumber(slot, slot >= 10 ? 0 : 1) }}×
        </span>
      </div>
    </div>
    <template v-if="mode === 'plinko'">
      <p class="text-body-xs">
        {{
          t('Bars: how often the ball lands in each slot. A ball pays more than the stake in %s of drops.', [
            formatPercent(plinkoWin, 1),
          ])
        }}
      </p>
      <!-- Exact chance of every slot, C(rows, k) ÷ 2^rows; a slot and its mirror share the chance and the payout. -->
      <table
        :class="$style.table"
        data-testid="chance-slots"
      >
        <caption class="text-body-xs">
          {{
            t(
              'Chance of each slot, %s rows. Slots are counted from the edge; the mirror slot on the other side is the same.',
              [rows],
            )
          }}
        </caption>
        <thead>
          <tr class="text-body-strong-xs">
            <th scope="col">{{ t('Slot from the edge') }}</th>
            <th scope="col">{{ t('Chance') }}</th>
            <th scope="col">{{ t('Model payout') }}</th>
          </tr>
        </thead>
        <tbody class="text-body-sm">
          <tr
            v-for="pocket in pockets"
            :key="pocket.slot"
          >
            <th scope="row">{{ pocket.slot }}</th>
            <td>{{ formatPercent(pocket.chance, pocket.digits) }}</td>
            <td>{{ formatNumber(pocket.payout, pocket.payout >= 10 ? 0 : 2) }}×</td>
          </tr>
        </tbody>
      </table>
    </template>

    <p class="text-body-xs">{{ predictorNote }}</p>
  </section>
</template>

<script setup lang="ts">
  // Exact odds of one round. Crash-type games: P(reach ×N) = RTP ÷ N. Mines: hypergeometric chance of opening
  // k safe tiles (utils/sim/draw.ts). Plinko: the chance of every slot is exact, C(rows, k) ÷ 2^rows for a ball that
  // goes left or right with equal chance at each peg; the payouts are the model table (getPlinkoTable) scaled to the
  // page game's RTP, not the paytable of a specific game, and the text says so.
  import { getPrimary, LAB_GAMES, type LabGameId } from '@/data/lab'
  import { getPercentDigits } from '@/utils/format'
  import { drawProbability } from '@/utils/sim/draw'
  import { getCashoutChance, getPlinkoTable, type PlinkoRisk, type PlinkoRows } from '@/utils/sim/games'

  const props = defineProps<{ game: LabGameId }>()

  const { t } = useLocale()
  const { formatNumber, formatPercent } = useMarket()

  const game = LAB_GAMES[props.game]
  const rtp = getPrimary(game).rtp
  const mode = computed(() => {
    if (props.game === 'mines') {
      return 'mines'
    }
    if (props.game === 'plinko') {
      return 'plinko'
    }
    return props.game === 'roulette' ? 'roulette' : 'multiplier'
  })

  const multiplier = ref(2)
  const streak = ref(3)
  const mines = ref(3)
  const tiles = ref(5)
  const risk = ref<PlinkoRisk>('medium')
  const rows = ref<PlinkoRows>(12)
  // Only the safe tiles can be opened: more mines lower the most tiles to open.
  watch(mines, (value) => {
    tiles.value = Math.min(tiles.value, 25 - value)
  })
  const rowOptions = computed(() =>
    ([8, 12, 16] as const).map((value) => ({ label: t('%s rows', [value]), value })),
  )

  // The first change of any input is the "used the calculator" signal for this page and visit.
  const { trackOnce } = useAnalytics()
  watch([multiplier, streak, mines, tiles, risk, rows], () => {
    trackOnce({ calculator: props.game, event: 'calculator_use' }, props.game)
  })
  const riskOptions = computed(() => [
    { label: t('Low risk'), value: 'low' as const },
    { label: t('Medium risk'), value: 'medium' as const },
    { label: t('High risk'), value: 'high' as const },
  ])

  const formula = computed(() => {
    switch (mode.value) {
      case 'mines':
        return t(
          '%s: a 5×5 board of 25 tiles, RTP %s. Chance to open k safe tiles in a row = C(25 − mines, k) ÷ C(25, k). Fair payout = RTP ÷ chance.',
          [game.title, formatPercent(rtp, 1)],
        )
      case 'plinko':
        return t(
          'Each peg sends the ball left or right with equal chance, so the chance of a slot is exact. Payouts are a model table scaled to RTP %s, not the paytable of a specific game.',
          [formatPercent(rtp, 1)],
        )
      case 'roulette':
        return t('Single zero, 37 pockets. Every bet returns %s of the stake on average.', [formatPercent(rtp, 1)])
      default:
        // The model is named with its RTP in the tool itself: the chance is exact for this model, not every crash game.
        return t('%s model at RTP %s: a round reaches ×N with chance RTP ÷ N.', [
          getPrimary(game).title,
          formatPercent(rtp, 1),
        ])
    }
  })

  const results = computed(() => {
    if (mode.value === 'mines') {
      // Counts are whole numbers: the hypergeometric chance has no meaning for 2.5 mines.
      const valid =
        Number.isInteger(mines.value) &&
        Number.isInteger(tiles.value) &&
        mines.value >= 1 &&
        mines.value <= 24 &&
        tiles.value >= 1 &&
        tiles.value <= 25 - mines.value
      const chance = valid ? drawProbability(25, mines.value, tiles.value, 0) : 0
      // 3 tiles past 22 mines is 1 in 2,300: enough decimals that it reads 0.0435% and 99.9565%, not 0% and 100%.
      const digits = getPercentDigits(Math.min(chance, 1 - chance))
      return [
        { label: t('Chance to open them all'), value: valid ? formatPercent(chance, digits) : '—' },
        { label: t('Fair payout at this RTP'), value: valid ? `×${formatNumber(rtp / chance, 2)}` : '—' },
        { label: t('Hit a mine on the way'), value: valid ? formatPercent(1 - chance, digits) : '—' },
      ]
    }
    if (mode.value === 'roulette') {
      return [
        { label: t('Red or black, pays ×2'), value: formatPercent(18 / 37, 1) },
        { label: t('A dozen, pays ×3'), value: formatPercent(12 / 37, 1) },
        { label: t('One number, pays ×36'), value: formatPercent(1 / 37, 1) },
      ]
    }
    const valid =
      multiplier.value >= 1.01 &&
      multiplier.value <= 1000 &&
      Number.isInteger(streak.value) &&
      streak.value >= 1 &&
      streak.value <= 50
    const chance = valid ? getCashoutChance(multiplier.value, rtp) : 0
    return [
      { label: t('One round reaches it'), value: valid ? formatPercent(chance, 1) : '—' },
      {
        label: t('%s rounds in a row reach it', [streak.value]),
        value: valid ? formatPercent(chance ** streak.value, 2) : '—',
      },
      { label: t('Returned per 100 staked'), value: formatNumber(rtp * 100, 1) },
    ]
  })

  const plinko = computed(() => getPlinkoTable(rows.value, risk.value, rtp))
  /** One side of the board, edge to centre: a slot and its mirror have the same chance and payout. */
  const pockets = computed(() =>
    plinko.value.probabilities.slice(0, rows.value / 2 + 1).map((chance, index) => ({
      chance,
      digits: getPercentDigits(chance),
      payout: plinko.value.multipliers[index] ?? 0,
      slot: index + 1,
    })),
  )
  const plinkoMax = computed(() => Math.max(...plinko.value.probabilities))
  const plinkoWin = computed(() =>
    plinko.value.multipliers.reduce(
      (sum, value, index) => (value > 1 ? sum + (plinko.value.probabilities[index] ?? 0) : sum),
      0,
    ),
  )

  const predictorNote = computed(() =>
    t('The same chance holds for every round: the base the AI predictor and strategy picker work from.'),
  )
</script>

<style module>
  .root {
    display: grid;
    gap: 16px;

    p {
      color: var(--lab-muted);
    }
  }

  .inputs {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;

    @media (max-width: 600px) {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .results {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;

    li {
      display: grid;
      gap: 4px;
      padding: 14px;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.04);
    }

    li:first-child strong {
      color: var(--lab-gain);
    }

    strong {
      color: var(--lab-text);
      font-variant-numeric: tabular-nums;
    }

    span {
      color: var(--lab-muted);
    }

    @media (max-width: 600px) {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .chips {
    display: grid;
    gap: 12px;
  }

  .board {
    display: grid;
    grid-template-columns: repeat(var(--slots, 13), minmax(0, 1fr));
    align-items: end;
    gap: 4px;
    height: 160px;
  }

  /* 17 slots on a phone: the payouts turn sideways so "1000×" still fits its column. */
  .board[data-dense] {
    gap: 2px;
    height: 180px;

    .slot span:last-child {
      writing-mode: vertical-rl;
      transform: rotate(180deg);
    }
  }

  .table {
    width: 100%;
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;

    caption {
      margin-bottom: 8px;
      color: var(--lab-muted);
      text-align: left;
    }

    th,
    td {
      padding: 8px 10px;
      border-bottom: 1px solid var(--lab-line-soft);
      text-align: right;
    }

    th:first-child {
      text-align: left;
    }

    thead th {
      color: var(--lab-muted);
    }

    tbody th {
      color: var(--lab-muted);
      font-weight: inherit;
    }

    td {
      color: var(--lab-text);
    }
  }

  .slot {
    display: grid;
    grid-template-rows: minmax(0, 1fr) auto;
    justify-items: center;
    gap: 6px;
    height: 100%;

    span:last-child {
      color: var(--lab-muted);
      font-variant-numeric: tabular-nums;
    }

    span[data-win] {
      color: var(--lab-gain);
    }
  }

  .slotBar {
    align-self: end;
    width: 100%;
    border-radius: 6px 6px 2px 2px;
    background: linear-gradient(180deg, var(--lab-accent), color-mix(in srgb, var(--lab-accent) 30%, transparent));
  }
</style>
