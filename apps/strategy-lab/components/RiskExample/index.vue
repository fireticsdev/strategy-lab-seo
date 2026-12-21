<template>
  <section
    class="lab-card grid min-w-0 gap-4 p-5 mb:p-4"
    :data-testid="kind + '-example'"
  >
    <h2 class="text-title-sm text-plain-950">{{ copy.heading }}</h2>
    <LabNumberField
      v-model="count"
      :label="copy.input"
      :min="1"
      :max="isFlight ? 10 : 12"
      integer
      :testid="kind + '-count'"
    />
    <dl
      class="grid gap-3 rounded-2xl bg-white/5 p-4 text-body-sm text-plain-750"
      aria-live="polite"
    >
      <div
        v-for="(value, index) in values"
        :key="index"
        class="flex items-center justify-between gap-3"
      >
        <dt>{{ copy.labels[index] }}</dt>
        <dd class="shrink-0 text-title-sm text-plain-950 tabular-nums">{{ value }}</dd>
      </div>
    </dl>
    <p class="text-body-xs text-plain-750">{{ copy.note }}</p>
  </section>
</template>

<script setup lang="ts">
  import type { ComparisonCopy } from '@/composables/page-content'

  import { getPrimary, LAB_GAMES } from '@/data/lab'
  import { martingaleExposure, signalOdds } from '@/utils/risk-example'
  import { getCashoutChance } from '@/utils/sim/games'

  const props = defineProps<{ copy: ComparisonCopy & { input: string }; kind: 'martingale' | 'signal' }>()
  const isFlight = props.kind === 'signal'
  const count = ref(isFlight ? 8 : 6)
  const { formatNumber, formatPercent } = useMarket()
  const { trackOnce } = useAnalytics()
  watch(count, () => trackOnce({ calculator: props.kind, event: 'calculator_use' }, props.kind))
  const values = computed(() => {
    if (isFlight) {
      const p = getCashoutChance(2, getPrimary(LAB_GAMES.aviator).rtp)
      const odds = signalOdds(count.value, p)
      return [formatPercent(odds.block, 3), formatPercent(odds.selected, 3), formatPercent(p, 1)]
    }
    const { cost, next, probability } = martingaleExposure(count.value)
    return [formatNumber(cost), formatNumber(next), formatNumber(cost + next), formatPercent(probability, 4)]
  })
</script>
