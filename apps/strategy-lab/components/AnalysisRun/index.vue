<template>
  <section
    :class="$style.root"
    aria-live="polite"
    data-testid="analysis-run"
  >
    <aside :class="$style.rail">
      <span
        class="text-title-2xs"
        :class="$style.eyebrow"
      >
        {{ t('Analysis in progress') }}
      </span>
      <LabStepRail
        :class="$style.steps"
        :steps="steps"
      />
      <!-- Narrow screens: the six stages as one line of segments with the name of the current one. -->
      <div :class="$style.compact">
        <div
          :class="$style.segments"
          aria-hidden="true"
        >
          <i
            v-for="step in steps"
            :key="step.key"
            :data-state="step.state"
          ></i>
        </div>
        <strong class="text-body-strong-sm">
          {{ t('Step %s of %s: %s', [current.index + 1, steps.length, current.title]) }}
        </strong>
        <span
          v-if="current.detail"
          class="text-body-xs"
        >
          {{ current.detail }}
        </span>
      </div>
      <button
        type="button"
        class="text-body-strong-xs"
        :class="$style.skip"
        :disabled="props.analysis.skipped.value"
        data-testid="analysis-skip"
        @click="props.analysis.skip()"
      >
        {{ props.analysis.skipped.value ? t('Finishing the numbers…') : t('Skip to the result') }}
        <BrickIcon
          name="arrow-right"
          class="size-4"
        />
      </button>
    </aside>

    <div :class="$style.stage">
      <Transition
        mode="out-in"
        :enterFromClass="$style.enterFrom"
        :enterActiveClass="$style.enterActive"
        :leaveActiveClass="$style.leaveActive"
        :leaveToClass="$style.leaveTo"
      >
        <div
          v-if="stage === 'model' || !stage"
          key="model"
          :class="$style.panel"
        >
          <h3 class="text-title-md">{{ t('Loading the game model') }}</h3>
          <ul :class="$style.lines">
            <li
              v-for="(line, index) in modelLines"
              :key="line.key"
              :style="{ animationDelay: `${index * 170}ms` }"
            >
              <span class="text-body-2xs">{{ line.key }}</span>
              <strong class="text-body-strong-sm">{{ line.value }}</strong>
            </li>
          </ul>
        </div>

        <div
          v-else-if="stage === 'rounds'"
          key="rounds"
          :class="$style.panel"
        >
          <h3 class="text-title-md">{{ t('Drawing the rounds') }}</h3>
          <p class="text-body-xs">
            {{
              t('The first %s rounds of this run, from seed %s. Highlighted rounds reach your target.', [
                40,
                plan.seed,
              ])
            }}
          </p>
          <LabRoundTicker
            :kind="game.round"
            :bet="target.roulette"
            :rounds="props.analysis.rounds.value"
            :rtp="primary.rtp"
            :runKey="plan.seed"
            :label="t('First rounds of the run')"
          />
          <p
            class="text-body-xs"
            :class="$style.tally"
          >
            {{ t('%s of %s reached the target, the game odds say %s.', tally) }}
          </p>
        </div>

        <div
          v-else-if="stage === 'sessions'"
          key="sessions"
          :class="$style.panel"
        >
          <div :class="$style.sessionsHead">
            <h3 class="text-title-md">{{ t('Playing %s sessions', [formatNumber(plan.sessions)]) }}</h3>
            <span
              class="text-body-xs"
              :class="$style.counter"
            >
              {{ t('%s sessions · %s rounds', [formatNumber(done), formatNumber(roundsPlayed)]) }}
            </span>
          </div>
          <div :class="$style.sessionsGrid">
            <LabGaugeDial
              :value="liveGoal"
              :interval="liveInterval"
              :text="formatPercent(liveGoal, 1)"
              :label="labLabels.goalShare(plan.goal, plan.budget)"
              :hint="intervalText"
            />
            <LabDotGrid
              :filled="done / plan.sessions"
              :parts="dotParts"
            />
          </div>
          <LabLivePaths
            v-if="summary"
            :paths="summary.paths"
            :bankroll="summary.bankroll"
            :goal="goalUnits"
            :goalLabel="labLabels.goalAmount(plan.goal, plan.budget)"
            :maxRounds="LAB_ROUNDS"
            :runKey="plan.seed"
            :label="t('Balance of the first sessions, round by round')"
          />
        </div>

        <div
          v-else-if="stage === 'versions'"
          key="versions"
          :class="$style.panel"
        >
          <h3 class="text-title-md">{{ t('Same plan in %s versions of the game', [game.versions.length]) }}</h3>
          <p class="text-body-xs">{{ t('Same tactic, bets, goal and seed. Only the RTP differs.') }}</p>
          <LabRaceBars
            :items="versionItems"
            :label="t('Versions of the game')"
          />
        </div>

        <div
          v-else-if="stage === 'tactics'"
          key="tactics"
          :class="$style.panel"
        >
          <h3 class="text-title-md">{{ t('Other tactics on the same rounds') }}</h3>
          <p class="text-body-xs">
            {{ t('%s in the same conditions, %s sessions each.', [game.title, formatNumber(plan.sessions)]) }}
          </p>
          <LabRaceBars
            :items="tacticItems"
            :label="t('Tactics')"
          />
        </div>

        <div
          v-else
          key="report"
          :class="[$style.panel, $style.report]"
        >
          <span
            :class="$style.reportIcon"
            aria-hidden="true"
          >
            <BrickIcon
              name="sparkles"
              class="size-7"
            />
          </span>
          <h3 class="text-title-md">{{ t('Building your report') }}</h3>
          <p class="text-body-xs">
            {{ t('%s sessions played in total.', [formatNumber(totalSessions)]) }}
          </p>
        </div>
      </Transition>
    </div>
  </section>
</template>

<script setup lang="ts">
  // Stage B of the analysis widget. Every number on screen is the worker's current state (composables/analysis.ts).
  import type { Analysis } from '@/composables/analysis'
  import type { RaceItem, RailStep } from '@/utils/view'
  import type { AnalysisStage } from '@/workers/analysis.worker'

  import {
    getGoalShareOfBudget,
    getLabConfig,
    getLabTarget,
    getPrimary,
    getTargetMultiplier,
    LAB_ROUNDS,
    LAB_UNITS,
    type LabGame,
    type LabPlan,
  } from '@/data/lab'
  import { createGameModel } from '@/utils/sim/games'
  import { getWilsonInterval } from '@/utils/sim/stats'

  const props = defineProps<{
    analysis: Analysis
    game: LabGame
    plan: LabPlan
    /** Betting systems compared, the visitor's own included. */
    tacticCount: number
  }>()

  const { t } = useLocale()
  const labels = useLabels()
  const labLabels = useLabLabels()
  const { formatNumber, formatPercent } = useMarket()
  const { money } = useCurrency()

  const STAGES: AnalysisStage[] = ['model', 'rounds', 'sessions', 'versions', 'tactics', 'report']

  const plan = computed(() => props.plan)
  const primary = computed(() => getPrimary(props.game))
  const target = computed(() => getLabTarget(props.game, plan.value.target))
  const stage = computed(() => props.analysis.stage.value)
  const summary = computed(() => props.analysis.sessions.value)
  const unit = computed(() => plan.value.budget / LAB_UNITS)
  const hasTarget = computed(() => plan.value.goal !== 'long')
  const goalUnits = computed(() => (hasTarget.value ? getGoalShareOfBudget(plan.value.goal) * LAB_UNITS : null))

  const done = computed(() => summary.value?.sessionsDone ?? 0)
  const roundsPlayed = computed(() => Math.round((summary.value?.meanRounds ?? 0) * done.value))
  const goalCount = computed(() => {
    if (!summary.value) {
      return 0
    }
    return hasTarget.value
      ? summary.value.ends.takeProfit
      : Math.round(summary.value.profitableShare * summary.value.sessionsDone)
  })
  const liveGoal = computed(() => (done.value ? goalCount.value / done.value : 0))
  const liveInterval = computed(() => (done.value ? getWilsonInterval(goalCount.value, done.value) : null))
  const intervalText = computed(() =>
    liveInterval.value
      ? t('±%s after %s sessions', [
          formatNumber(((liveInterval.value.high - liveInterval.value.low) / 2) * 100, 1),
          formatNumber(done.value),
        ])
      : '',
  )

  const dotParts = computed(() => {
    const ends = summary.value?.ends
    const total = Math.max(1, done.value)
    const goal = goalCount.value / total
    const bust = (ends?.bust ?? 0) / total
    return [
      { key: 'goal' as const, label: labLabels.goalShare(plan.value.goal, plan.value.budget), share: goal },
      { key: 'other' as const, label: t('stopped short of the goal'), share: Math.max(0, 1 - goal - bust) },
      { key: 'bust' as const, label: t('ran out of chips'), share: bust },
    ]
  })

  /** Chance that one round pays more than the stake: RTP ÷ multiplier, or the board's winning slots in Plinko. */
  const roundChance = computed(
    () => createGameModel(getLabConfig(props.game, plan.value, primary.value.rtp).target).winChance,
  )
  const tally = computed(() => {
    const rounds = props.analysis.rounds.value
    const hits = rounds.filter((round) => round.payout > 1).length
    return [hits, rounds.length, formatPercent(roundChance.value, 1)]
  })

  const modelLines = computed(() => {
    const lines = [
      {
        key: t('Game'),
        value: `${props.game.title} · ${labLabels.provider(primary.value)} · RTP ${formatPercent(primary.value.rtp, 2)}`,
      },
      {
        key: t('Target'),
        value: `${labLabels.target(props.game, target.value)} — ${labLabels.targetDetail(props.game, target.value)}`,
      },
      { key: t('Tactic'), value: `${labels.strategy(plan.value.strategy)}: ${labels.rule(plan.value.strategy)}` },
      {
        key: t('Bets'),
        value: t('first bet %s, 1% of a %s budget', [money(unit.value), money(plan.value.budget)]),
      },
      {
        key: t('Session'),
        value: hasTarget.value
          ? t('up to %s rounds or until %s', [
              LAB_ROUNDS,
              labLabels.goalAmount(plan.value.goal, plan.value.budget),
            ])
          : t('%s rounds, then count who is ahead', [LAB_ROUNDS]),
      },
      {
        key: t('Volume'),
        value: t('%s sessions · %s versions · %s tactics · seed %s', [
          formatNumber(plan.value.sessions),
          props.game.versions.length,
          props.tacticCount,
          plan.value.seed,
        ]),
      },
    ]
    if (!target.value.plinko && props.game.model !== 'slot') {
      lines.splice(2, 0, {
        key: t('Payout'),
        value: `×${formatNumber(getTargetMultiplier(props.game, target.value), 2)}`,
      })
    }
    return lines
  })

  const versionItems = computed((): RaceItem[] => {
    const live = new Map(props.analysis.versions.value.map((item) => [item.id, item]))
    return props.game.versions.map((version) => {
      const isPrimary = version.id === primary.value.id
      const item = live.get(version.id)
      return {
        cover: version.cover,
        id: version.id,
        label: version.title,
        note: `RTP ${formatPercent(version.rtp, 2)}`,
        own: version.own,
        progress: isPrimary ? 1 : (item?.done ?? 0) / plan.value.sessions,
        sublabel: labLabels.provider(version),
        value: isPrimary ? liveGoal.value : (item?.goalShare ?? 0),
      }
    })
  })

  const tacticItems = computed((): RaceItem[] => [
    {
      id: plan.value.strategy,
      label: labels.strategy(plan.value.strategy),
      own: true,
      progress: 1,
      sublabel: t('your tactic'),
      value: liveGoal.value,
    },
    ...props.analysis.tactics.value.map((item) => ({
      id: item.strategy,
      label: labels.strategy(item.strategy),
      progress: item.done / plan.value.sessions,
      sublabel: labels.strategyShort(item.strategy),
      value: item.goalShare,
    })),
  ])

  const totalSessions = computed(() => plan.value.sessions * (props.game.versions.length + props.tacticCount - 1))

  const steps = computed((): RailStep[] => {
    const finished = props.analysis.stagesDone.value
    const details: Record<AnalysisStage, string> = {
      model: `RTP ${formatPercent(primary.value.rtp, 2)} · ${labLabels.target(props.game, target.value)}`,
      report: '',
      rounds: props.analysis.rounds.value.length ? t('%s of %s reached the target', tally.value.slice(0, 2)) : '',
      sessions: done.value
        ? `${formatNumber(done.value)} / ${formatNumber(plan.value.sessions)} · ${formatPercent(liveGoal.value, 1)}`
        : '',
      tactics: props.analysis.tactics.value.length ? t('%s tactics', [props.tacticCount]) : '',
      versions: props.analysis.versions.value.length ? t('%s versions', [props.game.versions.length]) : '',
    }
    const titles: Record<AnalysisStage, string> = {
      model: t('Game model'),
      report: t('Report'),
      rounds: t('Rounds'),
      sessions: t('Sessions'),
      tactics: t('Tactics'),
      versions: t('Versions of the game'),
    }
    return STAGES.map((key) => ({
      detail: details[key],
      key,
      state: getStepState(key, finished),
      title: titles[key],
    }))
  })

  /** The stage on screen, for the one-line progress of narrow screens. */
  const current = computed(() => {
    const index = Math.max(
      0,
      steps.value.findIndex((step) => step.state === 'active'),
    )
    const step = steps.value[index]
    return { detail: step?.detail ?? '', index, title: step?.title ?? '' }
  })

  function getStepState(key: AnalysisStage, finished: AnalysisStage[]): RailStep['state'] {
    if (finished.includes(key)) {
      return 'done'
    }
    return stage.value === key ? 'active' : 'todo'
  }
</script>

<style module>
  .root {
    display: grid;
    grid-template-columns: 260px minmax(0, 1fr);
    gap: 24px;

    @media (max-width: 1024px) {
      grid-template-columns: minmax(0, 1fr);
      gap: 16px;
    }
  }

  .rail {
    display: grid;
    align-content: start;
    gap: 12px;
  }

  .compact {
    display: none;
  }

  /* Narrow screens: the progress stays on top as one line, the picture of the stage goes under it. */
  @media (max-width: 1024px) {
    .steps {
      display: none !important;
    }

    .compact {
      display: grid;
      gap: 6px;

      strong {
        color: var(--lab-text);
      }

      span {
        color: var(--lab-accent);
        font-variant-numeric: tabular-nums;
      }
    }
  }

  .segments {
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    gap: 4px;
    margin-bottom: 4px;

    i {
      height: 4px;
      border-radius: 2px;
      background: var(--lab-high);
      transition: background 0.3s ease;
    }

    i[data-state='done'] {
      background: var(--lab-accent);
    }

    i[data-state='active'] {
      background: var(--lab-accent-line);
    }
  }

  .eyebrow {
    color: var(--lab-accent);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .skip {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    width: 100%;
    min-height: 44px;
    padding: 0 14px;
    border-radius: 12px;
    background: var(--lab-raised);
    color: var(--lab-text);
    cursor: pointer;

    &:hover:not(:disabled) {
      background: var(--lab-high);
    }

    &:disabled {
      opacity: 0.6;
    }
  }

  /* One height for every picture, so the page does not jump when the stage changes. */
  .stage {
    min-height: 460px;
    min-width: 0;

    @media (max-width: 600px) {
      min-height: 560px;
    }
  }

  .panel {
    display: grid;
    align-content: start;
    gap: 14px;

    h3 {
      color: var(--lab-text);
    }

    p {
      color: var(--lab-muted);
    }
  }

  .lines {
    display: grid;
    gap: 8px;

    li {
      display: grid;
      grid-template-columns: 96px minmax(0, 1fr);
      gap: 12px;
      align-items: baseline;
      padding: 10px 14px;
      border-left: 2px solid var(--lab-accent);
      border-radius: 0 10px 10px 0;
      background: color-mix(in srgb, var(--lab-accent) 6%, transparent);
      opacity: 0;
      animation: lineIn 0.4s ease-out forwards;

      @media (max-width: 600px) {
        grid-template-columns: minmax(0, 1fr);
        gap: 2px;
      }
    }

    span {
      color: var(--lab-faint);
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }

    strong {
      color: var(--lab-text);
    }
  }

  .tally {
    font-variant-numeric: tabular-nums;
  }

  .sessionsHead {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
  }

  .counter {
    color: var(--lab-accent) !important;
    font-variant-numeric: tabular-nums;
  }

  .sessionsGrid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    align-items: center;
    gap: 20px;

    @media (max-width: 600px) {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .report {
    justify-items: center;
    padding-top: 80px;
    text-align: center;
  }

  .reportIcon {
    display: grid;
    place-items: center;
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background: var(--lab-accent-fill);
    color: var(--lab-ink);
    animation: glow 1.2s ease-in-out infinite;
  }

  .enterActive,
  .leaveActive {
    transition:
      opacity 0.28s ease,
      transform 0.28s ease;
  }

  .enterFrom {
    opacity: 0;
    transform: translateY(10px);
  }

  .leaveTo {
    opacity: 0;
    transform: translateY(-10px);
  }

  @keyframes lineIn {
    from {
      opacity: 0;
      transform: translateX(-8px);
    }

    to {
      opacity: 1;
      transform: none;
    }
  }

  @keyframes glow {
    50% {
      box-shadow: 0 0 40px color-mix(in srgb, var(--lab-accent) 60%, transparent);
    }
  }
</style>
