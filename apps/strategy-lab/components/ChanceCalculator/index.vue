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
        :step="1"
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
        :step="1"
        testid="chance-mines"
      />
      <LabNumberField
        v-model="tiles"
        :label="t('Tiles to open')"
        :min="1"
        :max="24"
        :step="1"
        testid="chance-tiles"
      />
    </div>
    <LabChoiceChips
      v-else-if="mode === 'plinko'"
      v-model="risk"
      :label="t('Risk')"
      :options="riskOptions"
      testid="chance-risk"
    />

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
      role="img"
      :aria-label="t('Plinko payouts by slot, 12 rows')"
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
    <p
      v-if="mode === 'plinko'"
      class="text-body-xs"
    >
      {{
        t('Bars: how often the ball lands in each slot. A ball pays more than the stake in %s of drops.', [
          formatPercent(plinkoWin, 1),
        ])
      }}
    </p>

    <p class="text-body-xs">{{ predictorNote }}</p>
  </section>
</template>

<script setup lang="ts">
  // Exact odds of one round. Crash-type games: P(reach ×N) = RTP ÷ N. Mines: hypergeometric chance of opening
  // k safe tiles (utils/sim/draw.ts). Plinko: the 12-row board of the model at the page game's RTP.
  import { getPrimary, LAB_GAMES, type LabGameId } from '@/data/lab'
  import { drawProbability } from '@/utils/sim/draw'
  import { getCashoutChance, getPlinkoTable, type PlinkoRisk } from '@/utils/sim/games'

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
  const tiles = ref(3)
  const risk = ref<PlinkoRisk>('medium')
  const riskOptions = computed(() => [
    { label: t('Low risk'), value: 'low' as const },
    { label: t('Medium risk'), value: 'medium' as const },
    { label: t('High risk'), value: 'high' as const },
  ])

  const formula = computed(() => {
    switch (mode.value) {
      case 'mines':
        return t(
          '25 tiles. Chance to open k safe tiles in a row = C(25 − mines, k) ÷ C(25, k). Fair payout = RTP ÷ chance.',
        )
      case 'plinko':
        return t('12 rows; each peg sends the ball left or right with equal chance. Payouts scaled to RTP %s.', [
          formatPercent(rtp, 1),
        ])
      case 'roulette':
        return t('Single zero, 37 pockets. Every bet returns %s of the stake on average.', [formatPercent(rtp, 1)])
      default:
        return t('A round reaches ×N with chance RTP ÷ N. RTP of %s: %s.', [game.title, formatPercent(rtp, 1)])
    }
  })

  const results = computed(() => {
    if (mode.value === 'mines') {
      const valid = mines.value >= 1 && mines.value <= 24 && tiles.value >= 1 && tiles.value <= 25 - mines.value
      const chance = valid ? drawProbability(25, mines.value, tiles.value, 0) : 0
      return [
        { label: t('Chance to open them all'), value: valid ? formatPercent(chance, 1) : '—' },
        { label: t('Fair payout at this RTP'), value: valid ? `×${formatNumber(rtp / chance, 2)}` : '—' },
        { label: t('Hit a mine on the way'), value: valid ? formatPercent(1 - chance, 1) : '—' },
      ]
    }
    if (mode.value === 'roulette') {
      return [
        { label: t('Red or black, pays ×2'), value: formatPercent(18 / 37, 1) },
        { label: t('A dozen, pays ×3'), value: formatPercent(12 / 37, 1) },
        { label: t('One number, pays ×36'), value: formatPercent(1 / 37, 1) },
      ]
    }
    const valid = multiplier.value >= 1.01 && multiplier.value <= 1000 && streak.value >= 1 && streak.value <= 50
    const chance = valid ? getCashoutChance(multiplier.value, rtp) : 0
    return [
      { label: t('One round reaches it'), value: valid ? formatPercent(chance, 1) : '—' },
      {
        label: t('%s rounds in a row reach it', [Math.round(streak.value)]),
        value: valid ? formatPercent(chance ** Math.round(streak.value), 2) : '—',
      },
      { label: t('Returned per 100 staked'), value: formatNumber(rtp * 100, 1) },
    ]
  })

  const plinko = computed(() => getPlinkoTable(12, risk.value, rtp))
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

  .board {
    display: grid;
    grid-template-columns: repeat(13, minmax(0, 1fr));
    align-items: end;
    gap: 4px;
    height: 160px;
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
