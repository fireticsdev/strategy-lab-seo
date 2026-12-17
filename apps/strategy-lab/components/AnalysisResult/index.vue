<template>
  <section
    :class="$style.root"
    data-testid="analysis-result"
  >
    <header :class="$style.head">
      <img
        :src="primary.cover"
        :alt="primary.title"
        aria-hidden="true"
        width="56"
        height="56"
        :class="$style.cover"
      />
      <div class="flex min-w-0 flex-col gap-1">
        <span
          class="text-title-2xs"
          :class="$style.eyebrow"
        >
          {{ t('Report') }} · {{ formatNumber(totalSessions) }} {{ t('sessions') }}
        </span>
        <strong class="text-title-md">{{ planLine }}</strong>
      </div>
      <button
        type="button"
        class="text-body-strong-xs"
        :class="$style.ghost"
        data-testid="analysis-edit"
        @click="props.onEdit"
      >
        <BrickIcon
          name="settings"
          class="size-4"
        />
        {{ t('Change the plan') }}
      </button>
    </header>

    <div :class="$style.hero">
      <LabGaugeDial
        :value="goalShare"
        :interval="interval"
        :text="formatPercent(goalShare, 1)"
        :label="labLabels.goalShare(plan.goal, plan.budget)"
        :hint="t('±%s at 95% confidence', [formatNumber(margin * 100, 1)])"
      />
      <div class="flex min-w-0 flex-col gap-4">
        <h3
          class="text-headline-sm"
          :class="$style.headline"
        >
          {{ headline }}
        </h3>
        <LabOutcomeBar
          :ends="props.result.primary.ends"
          :goal="goalShareOfBudget"
          :rounds="LAB_ROUNDS"
          :sessions="props.result.primary.sessionsDone"
        />
      </div>
    </div>

    <!-- The verdict: the best version of the game and the best tactic, one card each. -->
    <ul :class="$style.verdict">
      <li
        v-if="bestVersion"
        class="lab-card"
        data-testid="analysis-best-version"
      >
        <span class="text-body-xs">
          {{ props.game.catalog ? t('Best game for this plan') : t('Best version of the game') }}
        </span>
        <div :class="$style.verdictRow">
          <img
            v-if="bestVersion.cover"
            :src="bestVersion.cover"
            :alt="bestVersion.title"
            aria-hidden="true"
            width="44"
            height="44"
            loading="lazy"
          />
          <span class="flex min-w-0 flex-col gap-0.5">
            <strong class="truncate text-title-md">{{ bestVersion.title }}</strong>
            <span class="truncate text-body-xs">
              {{ bestVersion.provider }} · RTP {{ formatPercent(bestVersion.rtp, 2) }}
            </span>
          </span>
          <b class="text-title-xl">{{ formatPercent(bestVersion.share, 1) }}</b>
        </div>
        <LabSpinariumAction
          v-if="playVersion?.path"
          :path="playVersion.path"
          :target="plan.game"
          :caption="t('Try this tactic in %s', [playVersion.title])"
        />
      </li>
      <li
        v-if="topTactic"
        class="lab-card"
        data-testid="analysis-best-tactic"
      >
        <span class="flex items-center justify-between gap-2 text-body-xs">
          {{ tacticTitle }}
          <LabTacticInfo :tactic="topTactic.strategy">{{ t('How it works') }}</LabTacticInfo>
        </span>
        <div :class="$style.verdictRow">
          <i aria-hidden="true">
            <BrickIcon
              name="trophy2"
              class="size-5"
            />
          </i>
          <span class="flex min-w-0 flex-col gap-0.5">
            <strong class="truncate text-title-md">{{ labels.strategy(topTactic.strategy) }}</strong>
            <span class="truncate text-body-xs">
              {{
                betterTactic
                  ? t('the best of %s tactics', [props.result.tactics.length])
                  : t('your tactic is the best')
              }}
            </span>
          </span>
          <b class="text-title-xl">{{ formatPercent(topTactic.goalShare, 1) }}</b>
        </div>
        <LabSpinariumAction
          v-if="!bestVersion && playVersion?.path"
          :path="playVersion.path"
          :target="plan.game"
          :caption="t('Try this tactic in %s', [playVersion.title])"
        />
        <button
          v-if="betterTactic"
          type="button"
          class="text-body-strong-sm"
          :class="$style.secondary"
          data-testid="analysis-try-tactic"
          @click="props.onTactic(betterTactic.strategy)"
        >
          {{ t('Run the analysis with %s', [labels.strategy(betterTactic.strategy)]) }}
          <BrickIcon
            name="arrow-right"
            class="size-4"
          />
        </button>
        <LabTacticMoves
          :tactic="topTactic.strategy"
          dense
          testid="analysis-best-moves"
        />
      </li>
    </ul>

    <div :class="$style.actions">
      <button
        type="button"
        class="text-body-strong-sm"
        :class="$style.secondary"
        data-testid="analysis-rerun"
        @click="props.onRerun"
      >
        <BrickIcon
          name="refresh"
          class="size-4"
        />
        {{ t('New rounds, same plan') }}
      </button>
    </div>

    <p
      class="text-body-xs"
      :class="$style.cost"
    >
      {{ costLine }}
    </p>

    <!-- Everything behind the verdict, folded: open what you want to check. -->
    <div
      class="lab-card"
      :class="$style.more"
    >
      <details
        v-if="props.game.versions.length > 1"
        data-testid="analysis-versions"
      >
        <summary>
          <span class="text-title-sm">
            {{
              props.game.catalog
                ? t('Same plan in a recommended game')
                : t('Same plan in other versions of the game')
            }}
          </span>
          <span class="lab-chip">{{ props.result.versions.length }}</span>
          <BrickIcon
            name="chevron-down"
            class="size-5"
          />
        </summary>
        <div :class="$style.fold">
          <p class="text-body-xs">{{ t('Same tactic, bets, goal and seed; only the RTP differs.') }}</p>
          <LabRaceBars
            :items="versionItems"
            :label="t('Versions of the game')"
          />
          <p
            v-for="note in versionNotes"
            :key="note"
            class="text-body-2xs"
            :class="$style.faint"
          >
            {{ note }}
          </p>
        </div>
      </details>
      <details data-testid="analysis-tactics">
        <summary>
          <span class="text-title-sm">{{ t('All tactics on the same rounds') }}</span>
          <span class="lab-chip">{{ props.result.tactics.length }}</span>
          <BrickIcon
            name="chevron-down"
            class="size-5"
          />
        </summary>
        <div :class="$style.fold">
          <p class="text-body-xs">{{ t('%s in the same conditions and seed.', [primary.title]) }}</p>
          <LabRaceBars
            :items="tacticItems"
            :label="t('Tactics')"
            @info="openTactic"
          />
        </div>
      </details>
      <details data-testid="analysis-details">
        <summary>
          <span class="text-title-sm">{{ t('Details: chart and numbers') }}</span>
          <BrickIcon
            name="chevron-down"
            class="size-5"
          />
        </summary>
        <div :class="$style.fold">
          <LabBandChart
            :bands="props.result.primary.bands"
            :bankroll="props.result.primary.bankroll"
            :unit="unit"
          />
          <dl :class="$style.facts">
            <div
              v-for="fact in facts"
              :key="fact.label"
            >
              <dt class="text-body-2xs">{{ fact.label }}</dt>
              <dd class="text-title-sm">{{ fact.value }}</dd>
            </div>
          </dl>
        </div>
      </details>
    </div>
  </section>
</template>

<script setup lang="ts">
  // Stage C of the analysis widget: the report. Favourable real outcomes are large and green; the average cost of
  // the plan (house edge × amount wagered) is one plain line next to them, never hidden.
  import type { AnalysisResult } from '@/composables/analysis'
  import type { StrategyId } from '@/data/site'
  import type { RaceItem } from '@/utils/view'

  import {
    getGoalShareOfBudget,
    getLabTarget,
    getOwnVersion,
    getPrimary,
    LAB_ROUNDS,
    LAB_UNITS,
    type LabGame,
    type LabPlan,
  } from '@/data/lab'
  import { getWilsonInterval } from '@/utils/sim/stats'

  const props = defineProps<{
    game: LabGame
    onEdit: () => void
    onRerun: () => void
    onTactic: (strategy: StrategyId) => void
    plan: LabPlan
    result: AnalysisResult
  }>()

  const { t } = useLocale()
  const labels = useLabels()
  const labLabels = useLabLabels()
  const { formatNumber, formatPercent } = useMarket()
  const { money } = useCurrency()
  const tacticSheet = useTacticSheet()

  const plan = computed(() => props.plan)
  const primary = computed(() => getPrimary(props.game))
  const ownVersion = computed(() => getOwnVersion(props.game))
  const target = computed(() => getLabTarget(props.game, plan.value.target))
  const unit = computed(() => plan.value.budget / LAB_UNITS)
  const goalShareOfBudget = computed(() => getGoalShareOfBudget(plan.value.goal))
  const sessions = computed(() => props.result.primary.sessionsDone)

  const primaryResult = computed(() => props.result.versions.find((item) => item.id === primary.value.id))
  const goalShare = computed(() => primaryResult.value?.goalShare ?? 0)
  const interval = computed(() => getWilsonInterval(Math.round(goalShare.value * sessions.value), sessions.value))
  const margin = computed(() => (interval.value.high - interval.value.low) / 2)
  const best = computed(() => props.result.versions[0])
  /**
   * Where "try this tactic" leads, shown on the verdict card: the best version when Spinarium has it, otherwise the
   * game itself, otherwise its Spinarium version.
   */
  const playVersion = computed(() => {
    const top = props.game.versions.find((item) => item.id === best.value?.id)
    if (top?.path) {
      return top
    }
    return primary.value.path ? primary.value : ownVersion.value
  })
  /** A row of the tactics list is a strategy id: its info button opens the essence of that system, with this game. */
  function openTactic(id: string): void {
    const version = playVersion.value
    tacticSheet.open(
      id as StrategyId,
      version?.path ? { path: version.path, target: props.plan.game, title: version.title } : undefined,
    )
  }
  const totalSessions = computed(
    () => sessions.value * (props.result.versions.length + props.result.tactics.length - 1),
  )

  const planLine = computed(() =>
    [
      props.game.title,
      labels.strategy(plan.value.strategy),
      labLabels.target(props.game, target.value),
      t('budget %s', [money(plan.value.budget)]),
      labLabels.goal(plan.value.goal),
    ].join(' · '),
  )

  const headline = computed(() =>
    t('%s of 100 %s', [
      formatNumber(goalShare.value * 100, 0),
      labLabels.goalShare(plan.value.goal, plan.value.budget),
    ]),
  )

  /** The version with the largest share of sessions that reach the goal. */
  const bestVersion = computed(() => {
    const top = best.value
    const version = props.game.versions.find((item) => item.id === top?.id)
    if (!top || !version || props.game.versions.length < 2) {
      return undefined
    }
    return {
      cover: version.cover,
      provider: labLabels.provider(version),
      rtp: version.rtp,
      share: top.goalShare,
      title: version.title,
    }
  })

  const maxRtp = computed(() => Math.max(...props.game.versions.map((version) => version.rtp)))
  function bestBadge(tied: boolean): string {
    return tied ? t('Among the best') : t('Best terms')
  }

  const versionItems = computed((): RaceItem[] =>
    props.result.versions.map((item) => {
      const version = props.game.versions.find((entry) => entry.id === item.id)
      const tied = props.game.versions.filter((entry) => entry.rtp === maxRtp.value).length > 1
      return {
        badge: version?.own && version.rtp >= maxRtp.value ? bestBadge(tied) : undefined,
        cover: version?.cover,
        id: item.id,
        label: version?.title ?? item.id,
        note: t('returns %s of %s', [money(item.returnedPer100), money(100)]),
        own: version?.own,
        progress: 1,
        sublabel: `${version ? labLabels.provider(version) : ''} · RTP ${formatPercent(item.rtp, 2)}`,
        value: item.goalShare,
      }
    }),
  )

  const versionNotes = computed(() => {
    const notes: string[] = []
    if (props.game.similar && ownVersion.value) {
      notes.push(
        t('%s is a similar mechanic, not the same game: you cash out step by step, each step pays RTP ÷ chance.', [
          ownVersion.value.title,
        ]),
      )
    }
    if (ownVersion.value?.note === 'api') {
      notes.push(t('Roulette RTP as the catalogue lists it; the table rules are still being confirmed.'))
    }
    notes.push(t('RTP from the game catalogue, checked %s.', ['09.12.2026']))
    return notes
  })

  const rank = computed(() => props.result.tactics.findIndex((item) => item.strategy === plan.value.strategy) + 1)
  const tacticTitle = computed(() => t('Your tactic: place %s of %s', [rank.value, props.result.tactics.length]))
  const topTactic = computed(() => props.result.tactics[0])
  const betterTactic = computed(() => {
    const top = topTactic.value
    return top && top.strategy !== plan.value.strategy ? top : undefined
  })
  const tacticItems = computed((): RaceItem[] =>
    props.result.tactics.map((item) => ({
      id: item.strategy,
      label: labels.strategy(item.strategy),
      note: t('out of chips %s', [formatPercent(item.bustShare, 0)]),
      own: item.strategy === plan.value.strategy,
      progress: 1,
      sublabel: item.strategy === plan.value.strategy ? t('your tactic') : labels.strategyShort(item.strategy),
      value: item.goalShare,
    })),
  )

  const wagered = computed(() => props.result.primary.meanWagered * unit.value)
  const costLine = computed(() =>
    t('Simulation · RTP %s · wagered %s per session', [
      formatPercent(props.result.primary.rtp, 1),
      money(wagered.value),
    ]),
  )

  const facts = computed(() => {
    const summary = props.result.primary
    return [
      { label: t('Best 5% of sessions ended above'), value: money(summary.final.p95 * unit.value) },
      { label: t('Median session ended at'), value: money(summary.final.median * unit.value) },
      { label: t('Average session length'), value: t('%s rounds', [formatNumber(summary.meanRounds, 0)]) },
      { label: t('Wagered per session'), value: money(wagered.value) },
      { label: t('Seed'), value: String(plan.value.seed) },
    ]
  })
</script>

<style module>
  .root {
    display: grid;
    gap: 24px;
    animation: rise 0.5s ease-out;

    @media (max-width: 600px) {
      gap: 20px;
    }
  }

  .head {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 14px;

    strong {
      color: var(--lab-text);
    }

    @media (max-width: 600px) {
      grid-template-columns: auto minmax(0, 1fr);

      button {
        grid-column: 1 / -1;
        justify-self: start;
      }
    }
  }

  .cover {
    width: 56px;
    height: 56px;
    border-radius: 14px;
    object-fit: cover;
  }

  .eyebrow {
    color: var(--lab-accent);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .hero {
    display: grid;
    grid-template-columns: 300px minmax(0, 1fr);
    align-items: center;
    gap: 28px;

    @media (max-width: 860px) {
      grid-template-columns: minmax(0, 1fr);
      gap: 16px;
    }
  }

  .headline {
    color: var(--lab-gain);
  }

  /* The verdict: two cards with one name and one large number each. */
  .verdict {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 12px;

    li {
      display: grid;
      align-content: start;
      gap: 12px;
      min-width: 0;
      padding: 18px 20px;
      border-radius: var(--lab-radius);
    }

    li > span {
      color: var(--lab-muted);
    }

    @media (max-width: 600px) {
      grid-template-columns: minmax(0, 1fr);

      li {
        padding: 14px 16px;
      }
    }
  }

  .verdictRow {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;

    img,
    i {
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border-radius: 12px;
      object-fit: cover;
    }

    i {
      background: var(--lab-accent-soft);
      color: var(--lab-accent);
    }

    strong {
      color: var(--lab-text);
    }

    span span {
      color: var(--lab-faint);
    }

    b {
      color: var(--lab-gain);
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
  }

  .faint {
    color: var(--lab-faint) !important;
  }

  .cost {
    color: var(--lab-faint) !important;
    text-align: center;
  }

  /* The target action over the whole width, the quiet one under it. */
  .actions {
    display: grid;
    gap: 12px;
  }

  .ghost,
  .secondary {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 40px;
    padding: 0 14px;
    border-radius: 12px;
    background: var(--lab-raised);
    color: var(--lab-text);
    cursor: pointer;
    transition: background 0.15s ease;

    &:hover {
      background: var(--lab-high);
    }
  }

  .secondary {
    width: 100%;
    min-height: 48px;
    padding: 0 18px;
    border-radius: 14px;
  }

  /* Folded parts of the report: one card, a row per part. */
  .more {
    overflow: hidden;

    details + details {
      border-top: 1px solid var(--lab-line-soft);
    }

    summary {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto auto;
      align-items: center;
      gap: 10px;
      min-height: 60px;
      padding: 0 20px;
      color: var(--lab-text);
      cursor: pointer;
      list-style: none;

      &::-webkit-details-marker {
        display: none;
      }

      svg {
        color: var(--lab-muted);
        transition: transform 0.2s ease;
      }

      &:hover svg {
        color: var(--lab-accent);
      }
    }

    details[open] summary svg {
      transform: rotate(180deg);
    }

    @media (max-width: 600px) {
      summary {
        padding: 0 14px;
      }
    }
  }

  .fold {
    display: grid;
    gap: 12px;
    padding: 0 20px 20px;

    > p {
      color: var(--lab-muted);
    }

    @media (max-width: 600px) {
      padding: 0 12px 14px;
    }
  }

  .facts {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
    gap: 10px;

    div {
      display: grid;
      gap: 4px;
      padding: 12px 14px;
      border-radius: 12px;
      background: var(--lab-raised);
    }

    dt {
      color: var(--lab-faint);
    }

    dd {
      color: var(--lab-text);
      font-variant-numeric: tabular-nums;
    }
  }

  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(12px);
    }

    to {
      opacity: 1;
      transform: none;
    }
  }
</style>
