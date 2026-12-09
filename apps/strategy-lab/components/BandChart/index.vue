<template>
  <figure
    :class="$style.root"
    data-testid="band-chart"
  >
    <svg
      :class="$style.svg"
      :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
      preserveAspectRatio="none"
      role="img"
      :aria-label="t('How the bankroll moved over %s rounds', [formatNumber(lastRound)])"
    >
      <line
        :x1="0"
        :x2="WIDTH"
        :y1="y(bankroll)"
        :y2="y(bankroll)"
        :class="$style.start"
      />
      <path
        :d="area('p10', 'p90')"
        :class="$style.outer"
      />
      <path
        :d="area('p25', 'p75')"
        :class="$style.inner"
      />
      <path
        :d="line('expected')"
        :class="$style.expected"
      />
      <path
        :d="line('p50')"
        :class="$style.median"
      />
    </svg>
    <div
      :class="$style.axis"
      class="text-body-2xs"
      aria-hidden="true"
    >
      <span>{{ t('round %s', [0]) }}</span>
      <span>{{ t('round %s', [formatNumber(lastRound)]) }}</span>
    </div>
    <figcaption
      :class="$style.legend"
      class="text-body-xs"
    >
      <span data-key="median">{{ t('Median session: %s', [money(endOf('p50'))]) }}</span>
      <span data-key="expected">{{ t('By RTP alone: %s', [money(endOf('expected'))]) }}</span>
      <span data-key="band">{{ t('8 of 10 sessions inside the band') }}</span>
      <span data-key="start">{{ t('Start: %s', [money(bankroll * unit)]) }}</span>
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
  // Percentile bands of the balance by round from the run's own summary (utils/sim/run.ts): p10–p90 and
  // p25–p75 areas, the median session and where RTP alone would put the average session.
  import type { BandPoint } from '@/utils/sim/run'

  const props = defineProps<{
    bands: BandPoint[]
    /** Starting balance in simulation units. */
    bankroll: number
    /** USD per simulation unit. */
    unit: number
  }>()

  const WIDTH = 640
  const HEIGHT = 220
  const { t } = useLocale()
  const { formatNumber } = useMarket()
  const { money } = useCurrency()

  type Key = 'expected' | 'p10' | 'p25' | 'p50' | 'p75' | 'p90'

  const lastRound = computed(() => props.bands.at(-1)?.round ?? 0)
  const top = computed(() =>
    Math.max(props.bankroll * 1.2, ...props.bands.map((point) => Math.max(point.p90, point.expected))),
  )

  function area(low: Key, high: Key): string {
    const upper = props.bands.map((point) => `${x(point.round).toFixed(1)},${y(point[high]).toFixed(1)}`)
    const lower = props.bands
      .toReversed()
      .map((point) => `${x(point.round).toFixed(1)},${y(point[low]).toFixed(1)}`)
    return `M${upper.join('L')}L${lower.join('L')}Z`
  }

  function endOf(key: Key): number {
    return (props.bands.at(-1)?.[key] ?? props.bankroll) * props.unit
  }

  function line(key: Key): string {
    return props.bands
      .map((point, index) => `${index ? 'L' : 'M'}${x(point.round).toFixed(1)},${y(point[key]).toFixed(1)}`)
      .join('')
  }

  function x(round: number): number {
    return lastRound.value > 0 ? (round / lastRound.value) * WIDTH : 0
  }

  function y(value: number): number {
    return HEIGHT - (Math.max(0, value) / top.value) * (HEIGHT - 8)
  }
</script>

<style module>
  .root {
    display: grid;
    gap: 8px;
  }

  .svg {
    width: 100%;
    height: 220px;
    overflow: visible;

    @media (max-width: 600px) {
      height: 170px;
    }

    path,
    line {
      vector-effect: non-scaling-stroke;
    }
  }

  .start {
    stroke: var(--lab-faint);
    stroke-dasharray: 2 4;
  }

  .outer {
    fill: color-mix(in srgb, var(--lab-accent) 12%, transparent);
  }

  .inner {
    fill: color-mix(in srgb, var(--lab-accent) 22%, transparent);
  }

  .median {
    fill: none;
    stroke: var(--lab-accent);
    stroke-width: 2.5;
  }

  .expected {
    fill: none;
    stroke: var(--lab-data);
    stroke-dasharray: 6 5;
    stroke-width: 1.5;
  }

  .axis {
    display: flex;
    justify-content: space-between;
    color: var(--lab-faint);
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 18px;
    color: var(--lab-muted);

    span {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }

    span::before {
      content: '';
      width: 14px;
      height: 3px;
      border-radius: 2px;
    }

    [data-key='median']::before {
      background: var(--lab-accent);
    }

    [data-key='expected']::before {
      background: repeating-linear-gradient(90deg, var(--lab-data) 0 4px, transparent 4px 7px);
    }

    [data-key='band']::before {
      height: 10px;
      background: color-mix(in srgb, var(--lab-accent) 30%, transparent);
    }

    [data-key='start']::before {
      background: repeating-linear-gradient(90deg, var(--lab-faint) 0 2px, transparent 2px 5px);
    }
  }
</style>
