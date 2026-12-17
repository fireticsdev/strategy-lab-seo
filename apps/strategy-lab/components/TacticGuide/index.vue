<template>
  <div
    ref="rootRef"
    :class="$style.guide"
    data-testid="tactic-guide"
  >
    <ol
      :class="$style.stepper"
      :aria-label="t('Steps')"
    >
      <li
        v-for="(item, index) in stages"
        :key="item.key"
        :data-state="stageState(index)"
      >
        <button
          type="button"
          :class="$style.stepButton"
          :disabled="index > reached"
          :aria-current="index === stage ? 'step' : undefined"
          :data-testid="`tactic-guide-stage-${item.key}`"
          @click="goStage(index)"
        >
          <span
            :class="$style.stepBar"
            aria-hidden="true"
          ></span>
          <span
            class="text-body-strong-xs"
            :class="$style.stepLabel"
          >
            {{ index + 1 }}. {{ item.label }}
          </span>
        </button>
      </li>
    </ol>

    <header :class="$style.stageHead">
      <span
        class="text-body-2xs"
        :class="$style.stageCount"
      >
        {{ t('Step %s of %s', [stage + 1, stages.length]) }}
      </span>
      <h2 class="text-headline-sm">{{ stageTitle }}</h2>
    </header>

    <div
      v-if="stage === 0"
      :class="$style.options"
      role="radiogroup"
      :aria-label="t('Betting systems')"
    >
      <button
        v-for="item in ALL_TACTICS"
        :key="item"
        type="button"
        role="radio"
        :aria-checked="selected === item"
        :class="$style.option"
        :data-active="selected === item || undefined"
        :data-testid="`tactic-guide-tab-${item}`"
        @click="select(item)"
      >
        <span :class="$style.optionIcon">
          <BrickIcon
            :name="iconOf(item)"
            class="size-4"
          />
        </span>
        <span class="flex min-w-0 flex-col gap-0.5">
          <strong class="text-body-strong-sm">{{ labels.strategy(item) }}</strong>
          <span
            class="text-body-2xs"
            :class="$style.optionNote"
          >
            {{ labels.strategyShort(item) }}
          </span>
        </span>
        <span
          class="text-body-strong-2xs"
          :class="$style.level"
        >
          {{ levelOf(item) }}
        </span>
      </button>
    </div>

    <div
      v-else-if="stage === 1"
      :class="$style.panel"
      data-testid="tactic-guide-learn"
    >
      <LabTacticMoves
        :tactic="selected"
        dense
        testid="tactic-guide-moves"
      />
      <LabTacticDemo
        :tactic="selected"
        testid="tactic-guide"
      />
      <dl
        :class="$style.stats"
        data-testid="tactic-guide-stats"
      >
        <div
          :class="$style.stat"
          data-tone="gain"
        >
          <dt class="text-body-xs">{{ t('Reached +50%') }}</dt>
          <dd class="text-title-lg">{{ formatPercent(stats.goal, 1) }}</dd>
        </div>
        <div :class="$style.stat">
          <dt class="text-body-xs">{{ t('Lost the budget') }}</dt>
          <dd class="text-title-lg">{{ formatPercent(stats.bust, 1) }}</dd>
        </div>
        <div :class="$style.stat">
          <dt class="text-body-xs">{{ t('Biggest bet in a session') }}</dt>
          <dd class="text-title-lg">{{ money(stats.maxBet) }}</dd>
        </div>
      </dl>
      <p
        class="text-body-2xs"
        :class="$style.foot"
      >
        {{
          t('Simulation: %s sessions, budget %s, one unit %s, a ×2 bet at RTP %s, up to %s rounds, goal +50%.', [
            formatNumber(SIM_SESSIONS),
            money(SIM_BANKROLL),
            money(BASE),
            formatPercent(SIM_RTP, 0),
            SIM_ROUNDS,
          ])
        }}
      </p>
    </div>

    <LabGamePicker
      v-if="testVisited"
      v-show="stage === 2"
      :key="selected"
      :tactic="selected"
      :picked="pick?.game.alias"
      @pick="onPick"
    />

    <div
      v-if="stage === 3 && pick"
      :class="$style.plan"
      data-testid="tactic-guide-plan"
    >
      <div :class="$style.planHead">
        <img
          :src="getGameCover(pick.game)"
          :alt="pick.game.title"
          aria-hidden="true"
          width="72"
          height="72"
          :class="$style.planCover"
        />
        <div class="flex min-w-0 flex-col gap-1">
          <span
            class="text-body-2xs"
            :class="$style.planLabel"
          >
            {{ t('Your plan') }}
          </span>
          <strong class="truncate text-title-md">{{ pick.game.title }}</strong>
          <span
            class="text-body-xs"
            :class="$style.planNote"
          >
            {{ labels.strategy(selected) }} · {{ money(pick.budget) }} · {{ labLabels.goal(pick.goal) }}
          </span>
        </div>
      </div>
      <p
        v-if="pick.share !== undefined"
        class="text-body-sm"
        :class="$style.planShare"
      >
        <strong>{{ formatPercent(pick.share, 1) }}</strong>
        {{ labLabels.goalShare(pick.goal, pick.budget) }}
      </p>
      <LabTacticMoves
        :tactic="selected"
        dense
        :title="t('In the game')"
        testid="tactic-guide-plan-moves"
      />
      <LabSpinariumAction
        :path="getGamePath(pick.game)"
        :target="`guide_${selected}`"
        :caption="t('Play %s with %s', [pick.game.title, labels.strategy(selected)])"
      />
      <NuxtLink
        :to="analysisLink"
        class="text-body-strong-sm"
        :class="$style.link"
        data-testid="tactic-guide-analysis"
      >
        {{ t('Full analysis of this plan') }}
        <BrickIcon
          name="arrow-right"
          class="size-4"
        />
      </NuxtLink>
    </div>

    <footer :class="$style.nav">
      <button
        v-if="stage > 0"
        type="button"
        class="lab-btn lab-btn--ghost"
        :class="$style.back"
        :aria-label="t('Back')"
        data-testid="tactic-guide-back"
        @click="goStage(stage - 1)"
      >
        <BrickIcon
          name="arrow-left"
          class="size-4"
        />
        <span :class="$style.backLabel">{{ t('Back') }}</span>
      </button>
      <button
        v-if="stage < stages.length - 1"
        type="button"
        class="lab-btn"
        :class="$style.forward"
        :disabled="!canForward"
        data-testid="tactic-guide-forward"
        @click="goStage(stage + 1)"
      >
        {{ forwardLabel }}
        <BrickIcon
          name="arrow-right"
          class="size-4"
        />
      </button>
      <button
        v-else
        type="button"
        class="lab-btn lab-btn--ghost"
        :class="$style.forward"
        data-testid="tactic-guide-restart"
        @click="goStage(0)"
      >
        <BrickIcon
          name="refresh"
          class="size-4"
        />
        {{ t('Another strategy') }}
      </button>
    </footer>
  </div>
</template>

<script setup lang="ts">
  // Strategy steps: 1) choose a betting system, 2) see how it plays (moves, 8-round demo, numbers),
  // 3) test it in the recommended games (LabGamePicker ranks them by the share of sessions that reach the goal
  // and picks the best), 4) play that game by the plan. Back and Next on every step. A strategy page starts on
  // step 2; `?tactic=<id>` does too, and with `#games` it starts on step 3. The demo comes from
  // utils/tactic-demo.ts, the numbers from a seeded simulation (utils/sim/run.ts).
  import { type CatalogGame, getGameCover, getGamePath } from '@/data/catalog'
  import { ALL_TACTICS, LAB_SEED, type LabGoal } from '@/data/lab'
  import { type StrategyId } from '@/data/site'
  import { runSimulation } from '@/utils/sim/run'
  import { getGoalShare } from '@/utils/sim/stats'
  import { DEMO_BASE } from '@/utils/tactic-demo'
  import { toolOptions } from '@/utils/tool-options'

  interface GamePick {
    budget: number
    game: CatalogGame
    goal: LabGoal
    share?: number
  }

  interface Stage {
    key: string
    label: string
  }

  interface TacticStats {
    bust: number
    goal: number
    maxBet: number
  }

  const props = defineProps<{ tactic?: StrategyId }>()

  const BASE = DEMO_BASE
  const SIM_SESSIONS = 2000
  const SIM_BANKROLL = 100
  const SIM_ROUNDS = 200
  const SIM_RTP = 0.97

  const { localePath, t } = useLocale()
  const labels = useLabels()
  const labLabels = useLabLabels()
  const { icon: iconOf, level: levelOf } = useTacticCopy()
  const { money } = useCurrency()
  const { formatNumber, formatPercent } = useMarket()
  const route = useRoute()
  const rootRef = ref<HTMLElement>()
  const statsCache = new Map<StrategyId, TacticStats>()

  const stages: Stage[] = [
    { key: 'choose', label: t('Strategy') },
    { key: 'learn', label: t('How it works') },
    { key: 'test', label: t('Games') },
    { key: 'play', label: t('Play') },
  ]
  const selected = ref<StrategyId>(props.tactic ?? 'martingale')
  const stage = ref(props.tactic ? 1 : 0)
  const reached = ref(stage.value)
  const testVisited = ref(false)
  const pick = shallowRef<GamePick>()

  const stats = computed(() => statsOf(selected.value))
  const name = computed(() => labels.strategy(selected.value))
  const stageTitle = computed(() => {
    switch (stage.value) {
      case 0:
        return t('Choose a strategy')
      case 1:
        return t('How %s works', [name.value])
      case 2:
        return t('Games where %s works best', [name.value])
      default:
        return t('Play by the plan')
    }
  })
  const forwardLabel = computed(() => {
    switch (stage.value) {
      case 0:
        return t('Next: how it works')
      case 1:
        return t('Next: test it in games')
      default:
        return t('Next: play')
    }
  })
  const canForward = computed(() => stage.value !== 2 || Boolean(pick.value))
  const analysisLink = computed(() =>
    localePath(`/analysis#game=${pick.value?.game.alias ?? ''}&tactic=${selected.value}&run=1`),
  )

  function goStage(index: number): void {
    const next = Math.min(stages.length - 1, Math.max(0, index))
    if (next === 3 && !pick.value) {
      return
    }
    stage.value = next
    reached.value = Math.max(reached.value, next)
    if (next === 2) {
      testVisited.value = true
    }
    const top = rootRef.value?.getBoundingClientRect().top ?? 0
    if (top < 0) {
      rootRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  function onPick(game: CatalogGame, share: number | undefined, plan: { budget: number; goal: LabGoal }): void {
    pick.value = { ...plan, game, share }
  }

  /** A new strategy drops what was found for the old one: steps 3 and 4 open again only through step 2. */
  function select(tactic: StrategyId): void {
    if (tactic === selected.value) {
      return
    }
    selected.value = tactic
    testVisited.value = false
    pick.value = undefined
    reached.value = Math.min(reached.value, 1)
  }

  function stageState(index: number): 'active' | 'done' | 'todo' {
    if (index < stage.value) {
      return 'done'
    }
    return index === stage.value ? 'active' : 'todo'
  }

  /** Seeded simulation of the system: same seed, same numbers on the server and in the browser. */
  function statsOf(tactic: StrategyId): TacticStats {
    const cached = statsCache.get(tactic)
    if (cached) {
      return cached
    }
    const summary = runSimulation({
      bankroll: SIM_BANKROLL,
      baseBet: BASE,
      maxBet: null,
      maxRounds: SIM_ROUNDS,
      seed: LAB_SEED,
      sessions: SIM_SESSIONS,
      stopLoss: null,
      strategy: tactic,
      takeProfit: SIM_BANKROLL / 2,
      target: { cashout: 2, game: 'crash', rtp: SIM_RTP },
    })
    const result = {
      bust: summary.sessionsDone > 0 ? summary.ends.bust / summary.sessionsDone : 0,
      goal: getGoalShare(summary, true),
      maxBet: summary.maxBetSeen,
    }
    statsCache.set(tactic, result)
    return result
  }

  watch(
    () => props.tactic,
    (value) => {
      if (value) {
        select(value)
        stage.value = 1
      }
    },
  )

  function applyPreset(): void {
    const options = toolOptions(route)
    const wanted = ALL_TACTICS.find((item) => item === options.get('tactic'))
    if (wanted && !props.tactic) {
      select(wanted)
    }
    if ((wanted || props.tactic) && (route.hash === '#games' || options.get('step') === 'games')) {
      goStage(2)
    } else if (wanted || props.tactic) {
      goStage(1)
    } else {
      stage.value = 0
    }
  }
  onMounted(applyPreset)
  watch(() => route.fullPath, applyPreset)
</script>

<style module>
  .guide {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 18px;
    max-width: 880px;
    margin-inline: auto;
    scroll-margin-top: 88px;
  }

  /* Four steps as four bars: gold up to the current one. Names under the bars from tablet up. */
  .stepper {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 6px;
  }

  .stepButton {
    display: grid;
    gap: 8px;
    width: 100%;
    color: var(--lab-faint);
    text-align: left;
    cursor: pointer;

    &:disabled {
      cursor: default;
    }
  }

  .stepBar {
    height: 4px;
    border-radius: 999px;
    background: var(--lab-line);
    transition: background 0.25s ease;
  }

  li[data-state='done'] .stepBar,
  li[data-state='active'] .stepBar {
    background: var(--lab-accent);
  }

  li[data-state='done'] .stepButton,
  li[data-state='active'] .stepButton {
    color: var(--lab-text);
  }

  .stepLabel {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;

    /* Phones show the bars only; the label stays for screen readers as the button's name. */
    @media (max-width: 600px) {
      position: absolute;
      width: 1px;
      height: 1px;
      clip-path: inset(50%);
    }
  }

  .stageHead {
    display: grid;
    gap: 4px;

    h2 {
      color: var(--lab-text);
    }
  }

  .stageCount {
    color: var(--lab-accent);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .options {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;

    @media (max-width: 600px) {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .option {
    display: grid;
    grid-template-columns: 36px minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    padding: 12px 14px;
    border: 1px solid var(--lab-line-soft);
    border-radius: 16px;
    background: var(--lab-surface);
    color: var(--lab-text);
    text-align: left;
    cursor: pointer;
    transition:
      background 0.2s ease,
      border-color 0.2s ease;

    &:hover {
      background: var(--lab-raised);
    }
  }

  .option[data-active] {
    border-color: color-mix(in srgb, var(--lab-accent) 55%, transparent);
    background: var(--lab-accent-soft);

    .optionIcon {
      background: var(--lab-accent-fill);
      color: var(--lab-ink);
    }
  }

  .optionIcon {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 11px;
    background: var(--lab-raised);
    color: var(--lab-accent);
    transition: background 0.2s ease;
  }

  .optionNote {
    color: var(--lab-muted);
  }

  .level {
    padding: 3px 8px;
    border: 1px solid var(--lab-line);
    border-radius: 999px;
    color: var(--lab-muted);
    white-space: nowrap;
  }

  .panel {
    display: grid;
    gap: 16px;
    min-width: 0;
  }

  .stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;

    @media (max-width: 600px) {
      gap: 6px;

      .stat {
        padding: 10px;
      }
    }
  }

  .stat {
    display: grid;
    gap: 2px;
    padding: 14px 16px;
    border-radius: 16px;
    background: var(--lab-surface);

    dt {
      color: var(--lab-muted);
    }

    dd {
      color: var(--lab-text);
      font-variant-numeric: tabular-nums;
    }
  }

  .stat[data-tone='gain'] dd {
    color: var(--lab-gain);
  }

  .foot {
    color: var(--lab-faint);
  }

  /* Step 4: the picked game, the share of the plan, the moves to keep in mind, and the way to the game. */
  .plan {
    display: grid;
    gap: 16px;
  }

  .planHead {
    display: grid;
    grid-template-columns: 72px minmax(0, 1fr);
    align-items: center;
    gap: 14px;
  }

  .planCover {
    width: 72px;
    height: 72px;
    border-radius: 18px;
    object-fit: cover;
  }

  .planLabel {
    color: var(--lab-accent);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .planNote {
    color: var(--lab-muted);
  }

  .planShare {
    color: var(--lab-muted);

    strong {
      color: var(--lab-gain);
    }
  }

  .link {
    display: inline-flex;
    align-items: center;
    justify-self: start;
    gap: 6px;
    color: var(--lab-accent);

    &:hover {
      text-decoration: underline;
    }
  }

  .nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding-top: 16px;
    border-top: 1px solid var(--lab-line-soft);
  }

  /* Phones: Back is an arrow, Next takes the rest of the row and may wrap rather than run off the screen. */
  .back {
    flex: none;

    @media (max-width: 600px) {
      width: 52px;
      padding: 0;
    }
  }

  .backLabel {
    @media (max-width: 600px) {
      display: none;
    }
  }

  .forward {
    min-width: 0;
    margin-left: auto;

    @media (max-width: 600px) {
      flex: 1 1 auto;
      padding: 8px 16px;
      text-align: center;
      white-space: normal;
    }

    &:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
  }
</style>
