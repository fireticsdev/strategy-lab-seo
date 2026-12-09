<template>
  <figure
    :class="$style.root"
    data-testid="outcome-bar"
  >
    <div
      :class="$style.bar"
      role="img"
      :aria-label="parts.map((part) => `${part.label}: ${formatPercent(part.share, 0)}`).join(', ')"
    >
      <span
        v-for="part in parts"
        :key="part.key"
        :data-key="part.key"
        :style="{ flexGrow: part.share }"
      />
    </div>
    <figcaption :class="$style.legend">
      <span
        v-for="part in parts"
        :key="part.key"
        :data-key="part.key"
      >
        <strong class="text-title-md">{{ formatPercent(part.share, 0) }}</strong>
        <span class="text-body-xs">{{ part.label }}</span>
      </span>
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
  // How the sessions of one run ended, as shares of all sessions (SimulationSummary.ends).
  import type { SessionEnd } from '@/utils/sim/run'

  const props = defineProps<{
    ends: Record<SessionEnd, number>
    /** Goal as a share of the bankroll, e.g. 0.5 for +50%. */
    goal: number
    /** Rounds per session, for the label of sessions that played to the end. */
    rounds: number
    sessions: number
  }>()

  const { t } = useLocale()
  const { formatNumber, formatPercent } = useMarket()

  const parts = computed(() => {
    const total = Math.max(1, props.sessions)
    return [
      {
        key: 'takeProfit',
        label: t('Reached the goal, %s', [`+${formatPercent(props.goal, 0)}`]),
        share: props.ends.takeProfit / total,
      },
      {
        key: 'maxRounds',
        label: t('Played all %s rounds', [formatNumber(props.rounds)]),
        share: props.ends.maxRounds / total,
      },
      { key: 'stopLoss', label: t('Stopped at the loss limit'), share: props.ends.stopLoss / total },
      { key: 'bust', label: t('Ran out of chips'), share: props.ends.bust / total },
    ].filter((part) => part.share > 0)
  })
</script>

<style module>
  .root {
    display: grid;
    gap: 14px;
  }

  .bar {
    display: flex;
    gap: 3px;
    overflow: hidden;
    height: 14px;
    border-radius: 999px;

    span {
      flex-basis: 0;
      min-width: 4px;
    }
  }

  [data-key='takeProfit'] {
    --part: var(--lab-gain);
  }

  [data-key='maxRounds'] {
    --part: var(--lab-accent);
  }

  [data-key='stopLoss'] {
    --part: var(--lab-data);
  }

  [data-key='bust'] {
    --part: var(--lab-bust);
  }

  .bar span {
    background: var(--part);
  }

  .legend {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr));
    gap: 12px;

    > span {
      display: grid;
      gap: 2px;
      padding-inline-start: 12px;
      border-inline-start: 3px solid var(--part);
    }

    span span {
      color: var(--lab-muted);
    }
  }
</style>
