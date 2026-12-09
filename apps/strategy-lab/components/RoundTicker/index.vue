<template>
  <ol
    :class="$style.root"
    :aria-label="props.label"
    data-testid="round-ticker"
  >
    <li
      v-for="(item, index) in items"
      :key="`${props.runKey}-${index}`"
      :data-hit="item.hit || undefined"
      :data-tone="item.tone"
      :style="{ animationDelay: `${index * props.stepMs}ms` }"
      class="text-title-xs"
    >
      {{ item.text }}
    </li>
  </ol>
</template>

<script setup lang="ts">
  // The first rounds of the run as the game would show them (utils/view.ts getRoundView).
  import type { LabRoundKind } from '@/data/lab'
  import type { AnalysisRound } from '@/workers/analysis.worker'

  import { getRoundView } from '@/utils/view'

  const props = withDefaults(
    defineProps<{
      /** Roulette bet, to lay out the winning pockets first. */
      bet?: 'dozen' | 'red' | 'straight'
      kind: LabRoundKind
      label: string
      rounds: AnalysisRound[]
      rtp: number
      runKey: number | string
      stepMs?: number
    }>(),
    { bet: 'red', stepMs: 38 },
  )

  const { formatNumber } = useMarket()

  const items = computed(() =>
    props.rounds.map((round) => {
      const view = getRoundView(props.kind, round, props.rtp, props.bet)
      const text =
        view.kind === 'number'
          ? formatNumber(view.value, props.kind === 'dice' ? 2 : 0)
          : `${formatNumber(view.value, 2)}×`
      return { hit: view.hit, text, tone: view.tone }
    }),
  )
</script>

<style module>
  .root {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;

    li {
      display: inline-grid;
      place-items: center;
      min-width: 62px;
      min-height: 32px;
      padding: 0 10px;
      border: 1px solid var(--lab-line);
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.04);
      color: var(--lab-muted);
      font-variant-numeric: tabular-nums;
      opacity: 0;
      transform: translateY(6px) scale(0.96);
      animation: pop 0.32s ease-out forwards;
    }

    li[data-hit] {
      border-color: color-mix(in srgb, var(--lab-gain) 30%, transparent);
      background: var(--lab-raised);
      color: var(--lab-gain);
    }

    li[data-tone='red'] {
      min-width: 40px;
      background: rgba(220, 38, 38, 0.18);
    }

    li[data-tone='black'] {
      min-width: 40px;
      background: rgba(0, 0, 0, 0.45);
    }

    li[data-tone='zero'] {
      min-width: 40px;
      background: rgba(22, 163, 74, 0.3);
    }
  }

  @keyframes pop {
    to {
      opacity: 1;
      transform: none;
    }
  }
</style>
