<template>
  <section
    :class="$style.root"
    :data-testid="game + '-risk'"
  >
    <LabNumberField
      v-if="game === 'dice'"
      v-model="percent"
      :label="copy.input"
      :min="1"
      :max="95"
      :step="0.1"
      testid="dice-percent"
    />
    <template v-else>
      <LabChoiceChips
        v-model="earlier"
        :options="choices([1.5, 2, 3])"
        :label="copy.input"
        testid="road-earlier"
      />
      <LabChoiceChips
        v-model="later"
        :options="choices(laterOptions)"
        :label="copy.next"
        testid="road-later"
      />
    </template>
    <dl
      class="text-body-sm"
      aria-live="polite"
    >
      <div
        v-for="item in values"
        :key="item.label"
      >
        <dt>{{ item.label }}</dt>
        <dd class="text-title-sm">{{ item.value }}</dd>
      </div>
    </dl>
    <p class="text-body-xs">{{ copy.note }}</p>
  </section>
</template>

<script setup lang="ts">
  import type { RiskToolCopy } from '@/composables/page-content'

  import { getPrimary, LAB_GAMES, type LabGameId } from '@/data/lab'
  import { checkpointOdds, diceOdds } from '@/utils/game-risk'

  const props = defineProps<{ copy: RiskToolCopy; game: LabGameId }>()
  const { formatNumber, formatPercent } = useMarket()
  const { trackOnce } = useAnalytics()
  const percent = ref(50)
  const earlier = ref(2)
  const later = ref(5)
  const laterOptions = computed(() => [2, 3, 5].filter((point) => point > earlier.value))
  watch(
    earlier,
    () => {
      if (later.value <= earlier.value) {
        later.value = 5
      }
    },
    { flush: 'sync' },
  )
  watch([percent, earlier, later], () => {
    trackOnce({ calculator: props.game, event: 'calculator_use' }, props.game)
  })

  function choices(points: number[]): { label: string; value: number }[] {
    return points.map((value) => ({ label: multiplier(value), value }))
  }

  function multiplier(n: number): string {
    return `${formatNumber(n, 4)}×`
  }

  const values = computed(() => {
    const rtp = getPrimary(LAB_GAMES[props.game]).rtp
    const labels = props.copy
    if (props.game === 'dice') {
      const result = diceOdds(percent.value, rtp)
      return [
        { label: labels.first, value: multiplier(result.payout) },
        { label: labels.second, value: multiplier(result.fair) },
        {
          label: labels.third,
          value: result.misses < 0.000001 ? `< ${formatPercent(0.000001, 4)}` : formatPercent(result.misses, 4),
        },
        { label: labels.fourth, value: formatNumber(result.loss, 2) },
      ]
    }
    const result = checkpointOdds(earlier.value, later.value, rtp)
    return [
      { label: labels.first, value: formatPercent(result.first, 2) },
      { label: labels.second, value: formatPercent(result.last, 2) },
      { label: labels.third, value: formatPercent(result.conditional, 2) },
      { label: labels.fourth, value: formatPercent(result.fail, 2) },
    ]
  })
</script>

<style module>
  .root {
    display: grid;
    gap: 14px;
    color: var(--lab-muted);

    dl {
      padding: 2px 14px;
      border-radius: 14px;
      background: var(--lab-raised);
    }

    dl div {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-block: 12px;
    }

    dl div + div {
      border-top: 1px solid var(--lab-line-soft);
    }

    dd {
      flex-shrink: 0;
      color: var(--lab-text);
      font-variant-numeric: tabular-nums;
    }

    div:first-child dd {
      color: var(--lab-accent);
    }
  }
</style>
