<template>
  <aside
    :class="$style.root"
    data-testid="quick-answer"
  >
    <span
      class="text-title-2xs"
      :class="$style.eyebrow"
    >
      <BrickIcon
        name="flash"
        class="size-3.5"
      />
      {{ t('Short answer') }}
    </span>
    <p class="text-body-md">{{ answer }}</p>
    <ul :class="$style.stats">
      <li
        v-for="item in rows"
        :key="item.id"
        :data-own="item.own || undefined"
      >
        <span class="text-body-2xs">{{ item.label }}</span>
        <strong class="text-title-lg">{{ formatPercent(item.goalShare, 1) }}</strong>
        <span class="text-body-2xs">RTP {{ formatPercent(item.rtp, 2) }}</span>
      </li>
    </ul>
    <p
      class="text-body-2xs"
      :class="$style.note"
    >
      {{ note }}
    </p>
  </aside>
</template>

<script setup lang="ts">
  // Numbers computed while the page is built (same engine and seed as the widget, a smaller run), so the HTML a
  // search engine reads already holds the answer.
  import type { StrategyId } from '@/data/site'

  import {
    getDefaultPlan,
    getLabConfig,
    getLabTarget,
    getOwnVersion,
    getPrimary,
    LAB_GAMES,
    LAB_PRERENDER_SESSIONS,
    type LabGameId,
  } from '@/data/lab'
  import { compareVersions, type VersionResult } from '@/utils/sim/compare'

  const props = withDefaults(defineProps<{ game: LabGameId; strategy?: StrategyId }>(), { strategy: 'martingale' })

  const { t } = useLocale()
  const labels = useLabels()
  const labLabels = useLabLabels()
  const { formatNumber, formatPercent } = useMarket()
  const { money } = useCurrency()

  const game = LAB_GAMES[props.game]
  const plan = { ...getDefaultPlan(game, props.strategy), sessions: LAB_PRERENDER_SESSIONS }
  const primary = getPrimary(game)
  const own = getOwnVersion(game)
  // Crash already opens on the recommended game. Compare it with a real lower-RTP alternative.
  const reference =
    primary.id === own?.id
      ? (game.versions.find((version) => !version.own && version.rtp < primary.rtp) ?? primary)
      : primary
  const versions = own && own.rtp > reference.rtp ? [reference, own] : [primary]
  const target = getLabTarget(game, plan.target)

  const results = useState<VersionResult[]>(`quick:${props.game}:${props.strategy}`, () =>
    compareVersions(getLabConfig(game, plan, primary.rtp), versions),
  )

  const rows = computed(() =>
    versions.map((version) => ({
      goalShare: results.value.find((item) => item.id === version.id)?.goalShare ?? 0,
      id: version.id,
      label: `${version.title} · ${labLabels.provider(version)}`,
      own: version.own,
      rtp: version.rtp,
      title:
        reference.title === own?.title ? `${version.title} (RTP ${formatPercent(version.rtp, 2)})` : version.title,
    })),
  )

  const answer = computed(() => {
    const base = rows.value[0]
    const mine = rows.value[1]
    const planText = t('%s on %s, budget %s, goal %s', [
      labels.strategy(plan.strategy),
      labLabels.target(game, target),
      money(plan.budget),
      labLabels.goalAmount(plan.goal, plan.budget),
    ])
    if (!base) {
      return planText
    }
    if (!mine) {
      return t('%s: %s of 100 sessions reach the goal in %s.', [
        planText,
        formatNumber(base.goalShare * 100, 0),
        game.title,
      ])
    }
    return t('%s: %s of 100 sessions reach the goal in %s and %s of 100 in %s, where the RTP is higher.', [
      planText,
      formatNumber(base.goalShare * 100, 0),
      base.title,
      formatNumber(mine.goalShare * 100, 0),
      mine.title,
    ])
  })

  const note = computed(() =>
    t('%s simulated sessions per version · seed %s', [formatNumber(plan.sessions), plan.seed]),
  )
</script>

<style module>
  /* The short answer of a game page: a card with a gold line on its left edge. */
  .root {
    display: grid;
    gap: 12px;
    padding: 20px 22px;
    border-radius: var(--lab-radius-lg);
    background: var(--lab-surface);
    box-shadow:
      inset 3px 0 0 var(--lab-accent),
      var(--lab-lift);

    p {
      color: var(--lab-text);
    }

    @media (max-width: 600px) {
      padding: 16px;
    }
  }

  .eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--lab-accent);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .stats {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;

    li {
      display: grid;
      flex: 1;
      gap: 2px;
      min-width: 150px;
      padding: 12px 14px;
      border-radius: 14px;
      background: var(--lab-raised);
    }

    li[data-own] {
      box-shadow: inset 0 0 0 1px var(--lab-accent-line);

      strong {
        color: var(--lab-gain);
      }
    }

    span {
      color: var(--lab-muted);
    }

    strong {
      color: var(--lab-text);
      font-variant-numeric: tabular-nums;
    }
  }

  .note {
    color: var(--lab-faint) !important;
  }
</style>
