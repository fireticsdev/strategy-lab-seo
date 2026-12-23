<template>
  <section
    ref="root"
    :class="$style.root"
    data-testid="chance-calculator"
  >
    <p
      v-if="!series"
      class="text-body-xs"
    >
      {{ formula }}
    </p>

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

    <div
      v-if="game.id === 'aviator' || game.id === 'crash' || game.id === 'limbo'"
      :class="$style.presets"
    >
      <button
        v-for="value in [1.5, 2, 3, 5, 10]"
        :key="value"
        type="button"
        class="text-body-strong-xs"
        :aria-pressed="multiplier === value"
        :data-testid="`chance-preset-${value}`"
        @click="multiplier = value"
      >
        ×{{ formatNumber(value, 1) }}
      </button>
    </div>

    <ul
      v-if="mode !== 'plinko'"
      :data-mines="mode === 'mines' || undefined"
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
      :data-dense="rows >= 12 || undefined"
      role="group"
      :aria-label="t('Plinko payouts by slot, %s rows', [rows])"
    >
      <button
        v-for="(slot, index) in plinko.multipliers"
        :key="index"
        type="button"
        :aria-pressed="index === slotIndex"
        :aria-label="`${t('Slot from left')} ${index + 1}, ${formatPercent(plinko.probabilities[index] ?? 0, 4)}`"
        :class="$style.slot"
        @click="slotIndex = index"
      >
        <span
          :class="$style.slotBar"
          :style="{ height: `${Math.max(4, ((plinko.probabilities[index] ?? 0) / plinkoMax) * 100)}%` }"
        ></span>
        <span
          class="text-body-2xs"
          :data-win="slot > 1 || undefined"
        >
          {{ formatNumber(slot, slot >= 10 ? 0 : 2) }}×
        </span>
      </button>
    </div>
    <template v-if="mode === 'plinko'">
      <label
        :class="$style.slider"
        class="text-body-strong-xs"
      >
        <span>{{ t('Slot from left') }} · {{ slotIndex + 1 }} / {{ rows + 1 }}</span>
        <input
          v-model.number="slotIndex"
          type="range"
          min="0"
          :max="rows"
          step="1"
          data-testid="chance-slot"
          :aria-valuetext="`${slotIndex + 1} / ${rows + 1}`"
        />
      </label>
      <dl
        :class="$style.selection"
        class="text-body-xs"
        aria-live="polite"
        data-testid="chance-slot-result"
      >
        <div>
          <dt>{{ t('Chance') }}</dt>
          <dd>{{ formatPercent(selectedSlot.chance, 5) }}</dd>
        </div>
        <div>
          <dt>{{ t('Paths') }}</dt>
          <dd>{{ formatNumber(selectedSlot.paths) }} / {{ formatNumber(2 ** rows) }}</dd>
        </div>
        <div>
          <dt>{{ t('Model payout') }}</dt>
          <dd>{{ formatNumber(selectedSlot.payout, 4) }}×</dd>
        </div>
      </dl>
    </template>
    <div
      v-if="series"
      :lang="lang"
      :class="$style.series"
      data-testid="trial-odds"
    >
      <LabChoiceChips
        v-model="trials"
        :label="series.label"
        :options="counts"
        testid="trial-count"
      />
      <strong class="text-body-strong-sm">{{ series.outcome }}</strong>
      <dl
        :class="$style.selection"
        class="text-body-sm"
        aria-live="polite"
      >
        <div>
          <dt>{{ series.hit }}</dt>
          <dd>{{ probability(seriesResult.hit) }}</dd>
        </div>
        <div>
          <dt>{{ series.miss }}</dt>
          <dd>{{ probability(seriesResult.miss) }}</dd>
        </div>
      </dl>
      <p class="text-body-xs">{{ series.note }}</p>
    </div>
    <div
      v-if="wheel"
      :lang="lang"
      :class="$style.series"
      data-testid="roulette-balance"
    >
      <LabChoiceChips
        v-model="payout"
        :label="wheel.bet"
        :options="wheel.options.map((label, i) => ({ label, value: [2, 3, 36][i] ?? 2 }))"
        testid="wheel-bet"
      />
      <LabChoiceChips
        v-model="trials"
        :label="wheel.rounds"
        :options="counts"
        testid="wheel-count"
      />
      <dl
        :class="$style.selection"
        class="text-body-sm"
        aria-live="polite"
      >
        <div>
          <dt>{{ wheel.ahead }}</dt>
          <dd>{{ probability(balance.ahead) }}</dd>
        </div>
        <div>
          <dt>{{ wheel.even }}</dt>
          <dd>{{ probability(balance.even) }}</dd>
        </div>
        <div>
          <dt>{{ wheel.behind }}</dt>
          <dd>{{ probability(balance.behind) }}</dd>
        </div>
      </dl>
      <p class="text-body-xs">{{ wheel.note }}</p>
    </div>
    <section
      v-if="comparison"
      :class="$style.series"
      :lang="lang"
      :data-testid="game.id + '-comparison'"
    >
      <h2 class="text-title-sm">{{ comparison.heading }}</h2>
      <LabChoiceChips
        v-if="game.id === 'aviator'"
        v-model="secondExit"
        :label="comparison.input"
        :options="exitOptions"
        testid="aviator-second-exit"
      />
      <dl
        :class="$style.selection"
        class="text-body-sm"
        aria-live="polite"
      >
        <div
          v-for="(value, index) in comparisonValues"
          :key="index"
        >
          <dt>{{ comparison.labels[index] }}</dt>
          <dd>{{ value }}</dd>
        </div>
      </dl>
      <p class="text-body-xs">{{ comparison.note }}</p>
    </section>
    <LabSourceCopy
      v-if="sourceCopy && sourceText"
      :labels="sourceCopy"
      :text="sourceText"
    />
    <p
      v-if="series"
      class="text-body-xs"
    >
      {{ formula }}
    </p>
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

    <p
      v-if="!series && !wheel"
      class="text-body-xs"
    >
      {{ predictorNote }}
    </p>
  </section>
</template>

<script setup lang="ts">
  // Exact odds of one round. Crash-type games: P(reach ×N) = RTP ÷ N. Mines: hypergeometric chance of opening
  // k safe tiles (utils/sim/draw.ts). Plinko: the chance of every slot is exact, C(rows, k) ÷ 2^rows for a ball that
  // goes left or right with equal chance at each peg; the payouts are the model table (getPlinkoTable) scaled to the
  // page game's RTP, not the paytable of a specific game, and the text says so.
  import type { ComparisonCopy, SeriesCopy, SourceLabels, WheelCopy } from '@/composables/page-content'

  import { getPrimary, LAB_GAMES, type LabGameId } from '@/data/lab'
  import { getPercentDigits } from '@/utils/format'
  import { fixedStakeBalance, flightOutcomes, nextTile, pairedSlots } from '@/utils/odds-comparison'
  import { oddsFragment, readOddsFragment } from '@/utils/odds-link'
  import { rouletteBalance, trialOdds } from '@/utils/series-odds'
  import { drawProbability } from '@/utils/sim/draw'
  import { getCashoutChance, getPlinkoTable, type PlinkoRisk, type PlinkoRows } from '@/utils/sim/games'
  import { plinkoSlot } from '@/utils/slot-odds'

  const props = defineProps<{
    comparison?: ComparisonCopy
    game: LabGameId
    lang?: string
    series?: SeriesCopy
    sourceCopy?: SourceLabels
    wheel?: WheelCopy
  }>()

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

  const trials = ref(10)
  const payout = ref(2)
  const counts = [1, 10, 50, 100].map((value) => ({ label: String(value), value }))
  const balance = computed(() => rouletteBalance(payout.value, trials.value))

  function probability(value: number): string {
    if (value > 0 && value < 0.000001) {
      return `< ${formatPercent(0.000001, 4)}`
    }
    // Neither tail is impossible in a finite series of non-degenerate trials.
    if (value > 0.999999) {
      return `> ${formatPercent(0.999999, 4)}`
    }
    return formatPercent(value, Math.max(2, getPercentDigits(Math.min(value, 1 - value))))
  }

  const multiplier = ref(2)
  const secondExit = ref(5)
  const exitOptions = computed(() =>
    [1.5, 2, 5, 10].map((value) => ({ label: `${formatNumber(value, 1)}×`, value })),
  )
  const streak = ref(3)
  const mines = ref(3)
  const tiles = ref(5)
  const risk = ref<PlinkoRisk>('medium')
  const rows = ref<PlinkoRows>(12)
  const slotIndex = ref(6)
  watch(
    rows,
    (count) => {
      slotIndex.value = count / 2
    },
    { flush: 'sync' },
  )
  // Only the safe tiles can be opened: more mines lower the most tiles to open.
  watch(mines, (value) => {
    tiles.value = Math.min(tiles.value, 25 - value)
  })
  const rowOptions = computed(() =>
    ([8, 12, 16] as const).map((value) => ({ label: t('%s rows', [value]), value })),
  )

  const route = useRoute()
  const { siteUrl } = useRuntimeConfig().public
  const root = ref<HTMLElement | null>(null)
  let restoring = false

  function restore(hash: string): void {
    const preset = props.sourceCopy && readOddsFragment(props.game, hash)
    if (!preset) {
      return
    }
    // Flush row changes before applying the saved slot. Opening a link is not a user edit.
    restoring = true
    if (preset.game === 'plinko') {
      rows.value = preset.rows
      risk.value = preset.risk
      slotIndex.value = preset.slot - 1
    } else {
      payout.value = preset.payout
    }
    trials.value = preset.trials
    restoring = false
    nextTick(() => root.value?.closest('#calculator')?.scrollIntoView({ block: 'start' }))
  }
  onMounted(() => restore(route.hash))
  watch(() => route.hash, restore)

  // The first change of any input is the "used the calculator" signal for this page and visit.
  const { trackOnce } = useAnalytics()
  watch(
    [multiplier, secondExit, streak, mines, tiles, risk, rows, slotIndex, trials, payout],
    () => {
      if (!restoring) {
        trackOnce({ calculator: props.game, event: 'calculator_use' }, props.game)
      }
    },
    { flush: 'sync' },
  )
  const riskOptions = computed(() => [
    { label: t('Low risk'), value: 'low' as const },
    { label: t('Medium risk'), value: 'medium' as const },
    { label: t('High risk'), value: 'high' as const },
  ])

  const formula = computed(() => {
    switch (mode.value) {
      case 'mines':
        return `${game.title} 5×5 · RTP ${formatPercent(rtp, 1)} · p = C(25 − ${mines.value}, ${tiles.value}) / C(25, ${tiles.value})`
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
        { label: t('Hit a mine on the way'), value: valid ? formatPercent(1 - chance, digits) : '—' },
        { label: t('Model payout'), value: valid ? `×${formatNumber(rtp / chance, 2)}` : '—' },
        { label: t('Break-even payout'), value: valid ? `×${formatNumber(1 / chance, 2)}` : '—' },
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
        value: valid ? probability(chance ** streak.value) : '—',
      },
      { label: t('Returned per 100 staked'), value: formatNumber(rtp * 100, 1) },
    ]
  })

  const plinko = computed(() => getPlinkoTable(rows.value, risk.value, rtp))
  const selectedSlot = computed(() => plinkoSlot(plinko.value, slotIndex.value))
  const seriesResult = computed(() => {
    if (mode.value === 'plinko') {
      return trialOdds(selectedSlot.value.chance, trials.value)
    }
    const chance =
      mode.value === 'mines'
        ? drawProbability(25, mines.value, tiles.value, 0)
        : getCashoutChance(multiplier.value, rtp)
    return trialOdds(chance, trials.value)
  })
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

  const comparisonValues = computed(() => {
    switch (props.game) {
      case 'aviator': {
        const result = flightOutcomes(multiplier.value, secondExit.value, rtp)
        return [result.neither, result.lowerOnly, result.both].map(probability)
      }
      case 'crash':
      case 'roulette': {
        const isWheel = props.game === 'roulette'
        const gross = isWheel ? payout.value : multiplier.value
        const p = isWheel ? 36 / gross / 38 : getCashoutChance(gross, rtp)
        const result = fixedStakeBalance(gross, trials.value, p)
        return [result.ahead, result.even, result.behind].map(probability)
      }
      case 'mines': {
        const { left, safe, survival } = nextTile(mines.value, tiles.value)
        return [
          `${formatNumber(safe)} / ${formatNumber(left)}`,
          formatPercent(survival, 2),
          formatPercent(1 - survival, 2),
        ]
      }
      case 'plinko': {
        const pair = pairedSlots(plinko.value.probabilities, slotIndex.value, trials.value)
        const slots = [...new Set([pair.mirror, slotIndex.value])].sort((a, b) => a - b)
        return [
          slots.map((i) => i + 1).join(' + '),
          probability(pair.chance),
          probability(pair.hit),
          formatNumber(pair.median),
        ]
      }
      default:
        return []
    }
  })

  const sourceText = computed(() => {
    const count = trials.value
    if (props.game === 'plinko') {
      const slot = slotIndex.value + 1
      const hash = oddsFragment({ game: 'plinko', risk: risk.value, rows: rows.value, slot, trials: count })
      return [
        `ProbaFrame · Plinko · ${rows.value} rows · ${risk.value} risk`,
        `Slot ${slot} from the left has ${selectedSlot.value.paths} of ${2 ** rows.value} equally likely paths per drop.`,
        `Chance of hitting this slot at least once in ${count} independent ${count === 1 ? 'drop' : 'drops'} is ${probability(seriesResult.value.hit)}.`,
        `${siteUrl}/plinko${hash}`,
      ].join('\n')
    }
    if (props.game === 'roulette' && props.wheel) {
      const hash = oddsFragment({ game: 'roulette', payout: payout.value, trials: count })
      const bet = props.wheel.options[[2, 3, 36].indexOf(payout.value)]
      return [
        `ProbaFrame · Roulette · ${bet} · ${count} independent ${count === 1 ? 'spin' : 'spins'}`,
        'Chance of finishing ahead at one unit per spin, with all green outcomes losing.',
        `Single zero ${probability(balance.value.ahead)} · Double zero ${comparisonValues.value[0]}`,
        `${siteUrl}/roulette${hash}`,
      ].join('\n')
    }
    return ''
  })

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

  .series {
    display: grid;
    gap: 10px;
    padding-top: 12px;
    border-top: 1px solid var(--lab-line-soft);
    color: var(--lab-text);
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

  .results[data-mines] {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    strong {
      font-size: clamp(16px, 2vw, 22px);
      overflow-wrap: anywhere;
    }
  }

  .presets {
    display: flex;
    gap: 6px;
    button {
      flex: 1;
      min-height: 36px;
      border: 1px solid var(--lab-line-soft);
      border-radius: 12px;
      color: var(--lab-muted);
      cursor: pointer;
      &[aria-pressed='true'],
      &:hover {
        border-color: var(--lab-accent);
        color: var(--lab-accent);
      }
    }
  }
  .slider {
    display: grid;
    color: var(--lab-text);
    input {
      width: 100%;
      height: 34px;
      accent-color: var(--lab-accent);
      cursor: pointer;
    }
  }
  .selection {
    display: grid;
    gap: 8px;
    padding: 14px;
    border-radius: 14px;
    background: var(--lab-raised);
    color: var(--lab-muted);
    div {
      display: flex;
      justify-content: space-between;
      gap: 8px;
    }
    dd {
      flex-shrink: 0;
      color: var(--lab-text);
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
    div:first-child dd {
      color: var(--lab-accent);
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
    height: 130px;
  }

  /* 17 slots on a phone: the payouts turn sideways so "1000×" still fits its column. */
  .board[data-dense] {
    gap: 2px;
    height: 146px;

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
    min-width: 0;
    padding: 0;
    cursor: pointer;
    &[aria-pressed='true'] .slotBar,
    &:hover .slotBar {
      background: var(--lab-gain);
      box-shadow: 0 0 0 2px var(--lab-gain);
    }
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

  @media (max-width: 540px) {
    .slot span:last-child {
      writing-mode: vertical-rl;
      transform: rotate(180deg);
    }
  }

  .slotBar {
    align-self: end;
    width: 100%;
    border-radius: 6px 6px 2px 2px;
    background: linear-gradient(180deg, var(--lab-accent), color-mix(in srgb, var(--lab-accent) 30%, transparent));
  }
</style>
