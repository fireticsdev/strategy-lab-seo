<template>
  <section
    ref="rootRef"
    :class="$style.root"
    data-testid="forecast"
  >
    <form
      v-if="phase === 'idle'"
      :class="$style.idle"
      @submit.prevent="start"
    >
      <div :class="$style.panel">
        <LabGameTiles
          v-if="!props.game"
          v-model="form.game"
          :items="tiles"
          testid="forecast-game"
        />
        <div :class="$style.fields">
          <LabAmountField
            v-model="form.bet"
            :label="t('Bet per round')"
            :presets="LAB_BETS"
            :min="LAB_BET_LIMITS.min"
            :max="LAB_BET_LIMITS.max"
            testid="forecast-bet"
          />
        </div>
        <div :class="$style.submit">
          <button
            type="submit"
            class="lab-btn"
            :class="$style.run"
            :disabled="cooldownLeft > 0"
            data-testid="forecast-run"
          >
            <BrickIcon
              :name="cooldownLeft > 0 ? 'time-fill' : 'brain'"
              class="size-5"
            />
            <template v-if="cooldownLeft > 0">{{ t('Next forecast in %s', [clock(cooldownLeft)]) }}</template>
            <template v-else>
              <span :class="$style.runLong">{{ t('Forecast the next 10 rounds') }}</span>
              <span :class="$style.runShort">{{ t('Forecast 10 rounds') }}</span>
            </template>
          </button>
          <span class="text-body-xs">
            {{
              cooldownLeft > 0
                ? t('One forecast per game every %s: pick another game or wait.', [cooldownText])
                : t('%s · the AI picks the strategy from %s and builds a plan of 10 different bets', [
                    labGame.title,
                    ALL_TACTICS.length,
                  ])
            }}
          </span>
        </div>
      </div>

      <!-- What a forecast is made of, before the first run: the fixed mix of the 10 rounds and how it is built. -->
      <aside
        class="lab-card"
        :class="$style.preview"
      >
        <span class="lab-eyebrow">{{ t('Inside a forecast') }}</span>
        <ol
          :class="$style.previewRounds"
          :aria-label="t('The 10 rounds of a plan by risk')"
        >
          <li
            v-for="(tier, index) in PREVIEW_TIERS"
            :key="index"
            class="text-body-strong-xs"
            :data-level="tier"
          >
            {{ index + 1 }}
          </li>
        </ol>
        <ul
          class="text-body-sm"
          :class="$style.previewMix"
        >
          <li data-level="good">
            <strong>{{ PLAN_TIERS.good }}</strong>
            {{ t('safe bets that win often') }}
          </li>
          <li data-level="fair">
            <strong>{{ PLAN_TIERS.fair }}</strong>
            {{ t('bets with a medium payout') }}
          </li>
          <li data-level="bad">
            <strong>{{ PLAN_TIERS.bad }}</strong>
            {{ t('long shots, marked as not recommended') }}
          </li>
        </ul>
        <dl :class="$style.previewFacts">
          <div>
            <dt class="text-body-2xs">{{ t('Strategies tried') }}</dt>
            <dd class="text-title-md">{{ ALL_TACTICS.length }}</dd>
          </div>
          <div>
            <dt class="text-body-2xs">{{ t('Runs of the 10 rounds') }}</dt>
            <dd class="text-title-md">{{ formatNumber(RUNS) }}</dd>
          </div>
          <div>
            <dt class="text-body-2xs">{{ t('RTP of the %s model', [labGame.title]) }}</dt>
            <dd class="text-title-md">{{ formatPercent(primary.rtp, 1) }}</dd>
          </div>
        </dl>
      </aside>
    </form>

    <div
      v-else
      :class="$style.panel"
    >
      <header :class="$style.head">
        <img
          :src="labGame.cover"
          :alt="labGame.title"
          aria-hidden="true"
          width="48"
          height="48"
          :class="$style.headCover"
        />
        <div :class="$style.headText">
          <span
            class="text-title-2xs"
            :class="$style.eyebrow"
            :data-live="busy || undefined"
          >
            <i aria-hidden="true"></i>
            {{ stageTitle }}
          </span>
          <h3
            class="text-title-lg mb:text-title-sm"
            :class="$style.title"
          >
            {{ t('%s · next 10 rounds', [labGame.title]) }}
          </h3>
          <span
            class="text-body-2xs"
            :class="$style.model"
            data-testid="forecast-model"
          >
            {{ t('Model of %s at RTP %s', [labGame.title, formatPercent(primary.rtp, 1)]) }}
          </span>
        </div>
        <button
          v-if="phase === 'history' || phase === 'test'"
          type="button"
          class="text-body-strong-xs"
          :class="$style.ghost"
          @click="skip"
        >
          {{ t('Skip to the forecast') }}
        </button>
        <button
          v-else-if="phase === 'live'"
          type="button"
          class="text-body-strong-xs"
          :class="$style.ghost"
          data-testid="forecast-skip-live"
          @click="skipLive"
        >
          {{ t('End the forecast') }}
        </button>
        <button
          v-else
          type="button"
          class="text-body-strong-xs"
          :class="$style.ghost"
          @click="stopLive"
        >
          <BrickIcon
            name="settings"
            class="size-4"
          />
          {{ t('Change') }}
        </button>
      </header>

      <ol
        v-if="phase === 'history' || phase === 'test'"
        :class="$style.steps"
      >
        <li
          v-for="(step, index) in steps"
          :key="step.key"
          class="text-body-strong-xs"
          :data-state="step.state"
        >
          <span :class="$style.stepNum">{{ index + 1 }}</span>
          <span :class="$style.stepTitle">{{ step.title }}</span>
        </li>
      </ol>

      <div
        v-if="phase === 'history'"
        :class="$style.stage"
        aria-live="polite"
      >
        <p class="text-body-sm">
          {{
            t(
              '%s sample rounds of the %s model. Every round is independent: past rounds do not change the next.',
              [history.length, labGame.title],
            )
          }}
        </p>
        <LabRoundTicker
          :kind="labGame.round"
          :label="t('Sample rounds of the model')"
          :rounds="history"
          :rtp="primary.rtp"
          :bet="defaultTarget.roulette"
          :runKey="runKey"
          :stepMs="24"
        />
        <dl :class="$style.facts">
          <div>
            <dt class="text-body-xs">{{ t('Sample rounds') }}</dt>
            <dd class="text-title-sm">{{ history.length }}</dd>
          </div>
          <div>
            <dt class="text-body-xs">{{ t('Hit %s', [labLabels.target(labGame, defaultTarget)]) }}</dt>
            <dd class="text-title-sm">{{ formatPercent(historyHitShare, 0) }}</dd>
          </div>
          <div>
            <dt class="text-body-xs">{{ t('Model odds') }}</dt>
            <dd class="text-title-sm">{{ formatPercent(chanceOf(defaultTarget), 1) }}</dd>
          </div>
        </dl>
      </div>

      <div
        v-else-if="phase === 'test'"
        :class="$style.stage"
        aria-live="polite"
      >
        <p class="text-body-sm">
          {{ t('Playing the next 10 rounds %s times for every strategy and cash-out.', [formatNumber(RUNS)]) }}
        </p>
        <ul :class="$style.targets">
          <li
            v-for="row in tacticRows"
            :key="row.tactic"
            :data-best="row.best || undefined"
            :data-done="row.share !== undefined || undefined"
          >
            <span class="text-body-strong-sm">
              {{ labels.strategy(row.tactic) }}
              <small
                v-if="row.target"
                class="text-body-2xs"
              >
                {{ labLabels.target(labGame, row.target) }}
              </small>
            </span>
            <span :class="$style.track">
              <span :style="{ width: `${(row.share ?? 0) * 100}%` }"></span>
            </span>
            <strong class="text-body-strong-sm">
              {{ row.share === undefined ? '…' : formatPercent(row.share, 1) }}
            </strong>
          </li>
        </ul>
        <span class="text-body-xs">
          {{
            building
              ? t('The AI is building the plan: a different bet for every round, safe ones and long shots.')
              : t('Chance to finish the 10 rounds in profit')
          }}
        </span>
      </div>

      <template v-else>
        <div
          v-if="best && planResult"
          :class="$style.summary"
        >
          <div :class="$style.share">
            <strong class="text-display-sm">{{ formatPercent(planResult.share, 0) }}</strong>
            <span class="text-body-xs">
              {{ phase === 'result' ? t('Forecast was') : t('Chance to finish the next 10 rounds in profit') }}
            </span>
          </div>
          <div :class="$style.plan">
            <div :class="$style.planHead">
              <span
                class="text-title-xs"
                :class="$style.pick"
                data-testid="forecast-strategy"
              >
                <BrickIcon
                  name="brain"
                  class="size-4"
                />
                {{ t('AI strategy: %s', [labels.strategy(best.tactic)]) }}
              </span>
              <span class="text-body-xs">{{ labels.strategyShort(best.tactic) }}</span>
              <LabTacticInfo :tactic="best.tactic" />
            </div>
            <span class="text-body-xs">
              {{
                t('Bet %s · %s safe, %s medium and %s long-shot rounds', [
                  money(form.bet),
                  PLAN_TIERS.good,
                  PLAN_TIERS.fair,
                  PLAN_TIERS.bad,
                ])
              }}
            </span>
          </div>
          <dl :class="$style.stats">
            <div>
              <dt class="text-body-xs mb:text-body-2xs">{{ t('Without the red rounds') }}</dt>
              <dd class="text-body-strong-sm">{{ formatPercent(planResult.shareWithoutBad, 0) }}</dd>
            </div>
            <div>
              <dt class="text-body-xs mb:text-body-2xs">{{ t('Expected hits') }}</dt>
              <dd class="text-body-strong-sm">{{ t('%s of 10', [formatNumber(expectedHits, 1)]) }}</dd>
            </div>
            <div>
              <dt class="text-body-xs mb:text-body-2xs">{{ t('Strategies tried') }}</dt>
              <dd class="text-body-strong-sm">{{ ALL_TACTICS.length }}</dd>
            </div>
          </dl>
        </div>

        <p
          class="text-body-xs"
          :class="$style.notice"
          role="note"
          data-testid="forecast-notice"
        >
          <BrickIcon
            name="info-fill"
            class="size-4"
            :class="$style.noticeIcon"
          />
          {{ t('No guarantee: only chances from the game RTP and %s simulations.', [formatNumber(RUNS)]) }}
        </p>

        <div
          v-if="phase === 'live' && live"
          :class="$style.entry"
          :data-state="live.state"
          :data-level="live.level"
          aria-live="polite"
          data-testid="forecast-entry"
        >
          <span
            :class="$style.entryRing"
            :style="{ '--left': `${live.left * 100}%` }"
          >
            <strong class="text-body-strong-xs">{{ live.seconds }}</strong>
          </span>
          <div :class="$style.entryText">
            <span
              class="text-title-2xs"
              :class="$style.entryKicker"
            >
              <i aria-hidden="true"></i>
              {{ live.state === 'entry' ? live.verdict : t('Round in play') }}
            </span>
            <strong class="text-body-strong-sm">{{ entryTitle }}</strong>
            <span
              class="text-body-xs"
              :class="$style.entryDetail"
            >
              {{ live.detail }}
            </span>
          </div>
          <button
            v-if="canPlay"
            type="button"
            class="lab-btn lab-btn--sm"
            :class="$style.entryPlay"
            data-testid="forecast-entry-play"
            @click="playRound"
          >
            <BrickIcon
              name="play-fill"
              class="size-4"
            />
            {{ t('Play') }}
          </button>
          <span
            :class="$style.entryBar"
            :style="{ transform: `scaleX(${live.left})` }"
            aria-hidden="true"
          ></span>
        </div>

        <ol :class="$style.cards">
          <li
            v-for="(card, index) in cards"
            :key="index"
            :class="$style.card"
            :data-state="card.state"
            :data-level="card.tier"
            :style="{ animationDelay: `${index * 40}ms` }"
          >
            <span :class="$style.num">
              <span
                class="text-body-2xs"
                :class="$style.numLabel"
              >
                {{ t('Round %s', [index + 1]) }}
              </span>
              <span
                class="text-body-strong-sm"
                :class="$style.numShort"
                aria-hidden="true"
              >
                {{ index + 1 }}
              </span>
            </span>
            <span
              v-if="card.timer"
              class="text-body-strong-2xs"
              :class="$style.timer"
            >
              <i
                v-if="card.state === 'entry' || card.state === 'play'"
                :style="{ '--left': `${card.left * 100}%` }"
                aria-hidden="true"
              ></i>
              {{ card.timer }}
            </span>
            <div :class="$style.main">
              <span
                v-if="card.verdict"
                class="text-body-strong-2xs"
                :class="$style.verdict"
              >
                {{ card.verdict }}
              </span>
              <strong class="text-body-strong-sm">{{ card.action }}</strong>
              <span
                class="text-body-2xs"
                :class="$style.pays"
              >
                {{ card.pays }}
              </span>
            </div>
            <span
              :class="$style.ring"
              :style="{ '--share': `${card.chance * 100}%` }"
            >
              <span class="text-body-strong-2xs">{{ formatPercent(card.chance, 0) }}</span>
            </span>
            <dl :class="$style.money">
              <div>
                <dt class="text-body-2xs">{{ t('Bet') }}</dt>
                <dd class="text-body-strong-xs">{{ card.stake }}</dd>
              </div>
              <div>
                <dt class="text-body-2xs">{{ t('Win') }}</dt>
                <dd
                  class="text-body-strong-xs"
                  :class="$style.win"
                >
                  {{ card.win }}
                </dd>
              </div>
            </dl>
            <button
              v-if="canPlay && card.state !== 'done'"
              type="button"
              :class="$style.play"
              :aria-label="t('Play round %s', [index + 1])"
              :data-testid="`forecast-play-${index + 1}`"
              @click="playRound"
            >
              <BrickIcon
                name="play-fill"
                class="size-4"
              />
              <span
                class="text-body-strong-xs"
                :class="$style.playLabel"
              >
                {{ t('Play') }}
              </span>
            </button>
            <span
              :class="$style.progress"
              :style="{ transform: `scaleX(${card.progress})` }"
              aria-hidden="true"
            ></span>
          </li>
        </ol>
        <ul
          class="text-body-2xs"
          :class="$style.legend"
        >
          <li data-level="good">{{ t('Recommended') }}</li>
          <li data-level="fair">{{ t('Risky') }}</li>
          <li data-level="bad">{{ t('Dangerous, not recommended') }}</li>
          <li>{{ t('Ring: chance that the bet of the round wins') }}</li>
          <li>{{ t('Each round: %s s to enter, %s s in play', [timing.entry / 1000, timing.play / 1000]) }}</li>
        </ul>

        <p
          v-if="phase === 'result'"
          class="text-body-sm"
          :class="$style.result"
        >
          {{
            t(
              'All 10 rounds have passed. The results are in the game: the forecast only gave the odds and the bets.',
            )
          }}
        </p>

        <div :class="$style.bottom">
          <LabSpinariumAction
            v-if="ownVersion?.path"
            :path="ownVersion.path"
            :target="`forecast_${labGame.id}`"
            :caption="t('Play the next 10 rounds in %s', [ownVersion.title])"
          />
          <div
            v-if="phase === 'result'"
            :class="$style.actions"
          >
            <button
              type="button"
              class="text-body-strong-sm"
              :class="$style.ghost"
              :disabled="cooldownLeft > 0"
              data-testid="forecast-again"
              @click="start"
            >
              <BrickIcon
                :name="cooldownLeft > 0 ? 'time-fill' : 'refresh'"
                class="size-4"
              />
              {{ cooldownLeft > 0 ? t('Next forecast in %s', [clock(cooldownLeft)]) : t('New forecast') }}
            </button>
            <button
              type="button"
              class="text-body-strong-sm"
              :class="$style.ghost"
              @click="stopLive"
            >
              {{ t('Another game') }}
            </button>
          </div>
        </div>
        <p
          class="text-body-2xs"
          :class="$style.foot"
        >
          {{
            t('Model of %s at RTP %s · %s runs per cash-out · seed %s', [
              labGame.title,
              formatPercent(primary.rtp, 1),
              formatNumber(RUNS),
              seed,
            ])
          }}
        </p>
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
  // Forecast for the next 10 rounds of a Spinarium Original (data/catalog.ts PREDICTOR_ORIGINALS). The first
  // stage ('history') shows sample rounds drawn from the game model: an illustration only, they do not feed the
  // forecast (the test runs on seed + 1 and rounds are independent), so no text may say the predictor reads a
  // history. The test stage plays the next 10 rounds RUNS times for every strategy
  // (ALL_TACTICS) with every cash-out (workers/search.worker.ts) and recommends the strategy with the best chance
  // to finish in profit, so the visitor never picks one. Then it builds the plan (utils/sim/plan.ts): a bet of the
  // game for every round in a fixed mix of safe, medium and long-shot bets (data/predictor.ts), so a forecast always
  // shows risky rounds; the colour of a round is the risk of its bet. The live stage runs the rounds on the game's
  // own schedule (TIMING): an entry window with a countdown, then the round in play. The forecast never shows
  // outcomes: the round is played in the game. One forecast per game every FORECAST_COOLDOWN_MS.
  import { FORECAST_COOLDOWN_MS } from '@/composables/forecast-cooldown'
  import { getGameCover, getPredictorGame, PREDICTOR_ORIGINALS, toPlayGame } from '@/data/catalog'
  import {
    ALL_TACTICS,
    getDefaultTarget,
    getLabConfig,
    getOwnVersion,
    getPrimary,
    getTargetChance,
    LAB_BET_LIMITS,
    LAB_BETS,
    type LabGame,
    type LabTarget,
  } from '@/data/lab'
  import {
    type BetTier,
    FORECAST_HISTORY,
    FORECAST_ROUNDS,
    FORECAST_RUNS,
    getPredictorBets,
    getRouletteSpot,
    PLAN_TIERS,
    type PredictorBet,
    type RouletteSpot,
  } from '@/data/predictor'
  import { type StrategyId } from '@/data/site'
  import { createGameModel } from '@/utils/sim/games'
  import { buildPlan, type PlanResult } from '@/utils/sim/plan'
  import { getRandomSeed } from '@/utils/sim/rng'
  import { type DrawnRound, drawRounds } from '@/utils/sim/rounds'
  import { createBettor } from '@/utils/sim/strategies'

  type CardState = 'done' | 'entry' | 'play' | 'wait'
  type Phase = 'history' | 'idle' | 'live' | 'result' | 'test'

  const props = withDefaults(defineProps<{ game?: string; games?: string[] }>(), {
    game: undefined,
    games: () => PREDICTOR_ORIGINALS.map((game) => game.alias),
  })
  const RUNS = FORECAST_RUNS
  const ROUNDS = FORECAST_ROUNDS
  const HISTORY = FORECAST_HISTORY
  const HISTORY_MS = 2600
  const TEST_MS = 4200
  const PLAN_SESSIONS = 3000
  /** The rounds of a plan by risk, as the idle preview draws them: safe first, long shots last. */
  const PREVIEW_TIERS: BetTier[] = [
    ...Array<BetTier>(PLAN_TIERS.good).fill('good'),
    ...Array<BetTier>(PLAN_TIERS.fair).fill('fair'),
    ...Array<BetTier>(PLAN_TIERS.bad).fill('bad'),
  ]
  /** Entry window and round length per mechanic, close to the pace of the games themselves. */
  const TIMING: Record<LabGame['round'], { entry: number; play: number }> = {
    dice: { entry: 10_000, play: 5000 },
    multiplier: { entry: 10_000, play: 15_000 },
    plinko: { entry: 10_000, play: 6000 },
    roulette: { entry: 20_000, play: 15_000 },
    slot: { entry: 10_000, play: 5000 },
    steps: { entry: 10_000, play: 12_000 },
  }

  const { t } = useLocale()
  const labels = useLabels()
  const labLabels = useLabLabels()
  const { canLinkGames, formatNumber, formatPercent } = useMarket()
  const spinarium = useSpinarium()
  const { money, signedMoney } = useCurrency()
  const { track } = useAnalytics()
  const search = useSearch()
  const cooldown = useForecastCooldown()
  const rootRef = ref<HTMLElement>()

  const form = reactive<{ bet: number; game: string }>({
    bet: 1,
    game: toAlias(props.game) ?? props.games[0] ?? 'crash',
  })
  const phase = ref<Phase>('idle')
  const seed = ref(0)
  const runKey = ref(0)
  const history = ref<DrawnRound[]>([])
  const planResult = shallowRef<PlanResult>()
  const building = ref(false)
  const liveStart = ref(0)
  const now = ref(0)
  const wallNow = ref(0)
  let skipHistory: (() => void) | null = null
  let frameId = 0
  let wallTimer: ReturnType<typeof setInterval> | undefined

  const tiles = computed(() =>
    props.games
      .map((alias) => getPredictorGame(alias))
      .filter((game) => game !== undefined)
      .map((game) => ({ cover: getGameCover(game), id: game.alias, title: game.title })),
  )
  const labGame = computed(() => {
    const game = getPredictorGame(form.game) ?? PREDICTOR_ORIGINALS[0]
    if (!game) {
      throw new Error('No Spinarium Original to forecast')
    }
    return toPlayGame(game)
  })
  const primary = computed(() => getPrimary(labGame.value))
  const ownVersion = computed(() => getOwnVersion(labGame.value))
  /** Every round has its own way to the game: no scrolling down to the button under the list. */
  const canPlay = computed(() => canLinkGames.value && Boolean(ownVersion.value?.path))
  const defaultTarget = computed(() => getDefaultTarget(labGame.value))
  const bets = computed(() => getPredictorBets(labGame.value, primary.value.rtp))
  const timing = computed(() => TIMING[labGame.value.round])
  const slotMs = computed(() => timing.value.entry + timing.value.play)
  const busy = computed(() => phase.value === 'history' || phase.value === 'test' || phase.value === 'live')
  const cooldownLeft = computed(() => cooldown.left(form.game, wallNow.value))
  const cooldownText =
    FORECAST_COOLDOWN_MS >= 60_000
      ? t('%s min', [FORECAST_COOLDOWN_MS / 60_000])
      : t('%s s', [FORECAST_COOLDOWN_MS / 1000])

  const stageTitle = computed(() => {
    switch (phase.value) {
      case 'history':
        return t('Model rounds')
      case 'live':
        return t('Live forecast')
      case 'result':
        return t('Forecast finished')
      case 'test':
        return building.value ? t('Building the plan') : t('Testing strategies')
      default:
        return t('Forecast ready')
    }
  })

  const steps = computed(() => {
    const order: Phase[] = ['history', 'test', 'live', 'result']
    const current = order.indexOf(phase.value)
    return [
      { key: 'history', title: t('Model') },
      { key: 'test', title: t('Strategies') },
      { key: 'live', title: t('Live rounds') },
      { key: 'result', title: t('Done') },
    ].map((step, index) => ({ ...step, state: stepState(index, current) }))
  })

  const historyHitShare = computed(() => {
    const hits = history.value.filter((round) => round.payout > 1).length
    return history.value.length ? hits / history.value.length : 0
  })

  // Every strategy with every cash-out of the game; a strategy's row shows its best cash-out once all are in.
  const results = computed(() =>
    ALL_TACTICS.flatMap((tactic) =>
      labGame.value.targets.flatMap((target) => {
        const result = search.results.value.find((item) => item.id === searchId(tactic, target))
        return result ? [{ result, tactic, target }] : []
      }),
    ),
  )

  const best = computed(() => {
    const row = results.value.toSorted(
      (left, right) =>
        right.result.goalShare - left.result.goalShare || right.result.expectedProfit - left.result.expectedProfit,
    )[0]
    return row ? { share: row.result.goalShare, tactic: row.tactic, target: row.target } : undefined
  })
  const tactic = computed<StrategyId>(() => best.value?.tactic ?? 'flat')

  const tacticRows = computed(() =>
    ALL_TACTICS.map((item) => {
      const own = results.value.filter((row) => row.tactic === item)
      const top = own.toSorted((left, right) => right.result.goalShare - left.result.goalShare)[0]
      const done = own.length === labGame.value.targets.length
      return {
        best: done && best.value?.tactic === item,
        share: done ? top?.result.goalShare : undefined,
        tactic: item,
        target: done ? top?.target : undefined,
      }
    }),
  )

  // The plan in the game's own terms: what to bet, what it pays and the chance of the round, from the game model.
  const rounds = computed(() =>
    (planResult.value?.picks ?? []).flatMap((pick, index) => {
      const bet = bets.value[pick]
      if (!bet) {
        return []
      }
      const model = createGameModel(bet.target)
      const multiplier = bet.plinko ? model.maxMultiplier : bet.multiplier
      const pays = formatNumber(multiplier, 2)
      const chance = formatPercent(model.winChance, 1)
      return [
        {
          action: actionOf(bet, model.winChance, index),
          chance: model.winChance,
          multiplier,
          pays: bet.plinko
            ? t('Up to ×%s · round chance %s', [pays, chance])
            : t('Pays ×%s · round chance %s', [pays, chance]),
          tier: bet.tier,
          upTo: Boolean(bet.plinko),
        },
      ]
    }),
  )
  const expectedHits = computed(() => rounds.value.reduce((sum, round) => sum + round.chance, 0))

  // Live schedule: time since the live stage started, the round in progress and the rounds already finished.
  const elapsed = computed(() => (phase.value === 'live' ? Math.max(0, now.value - liveStart.value) : 0))
  const revealed = computed(() => {
    if (phase.value === 'result') {
      return ROUNDS
    }
    return phase.value === 'live' ? Math.min(ROUNDS, Math.floor(elapsed.value / slotMs.value)) : 0
  })

  const live = computed(() => {
    const round = rounds.value[revealed.value]
    if (phase.value !== 'live' || !round) {
      return undefined
    }
    const offset = elapsed.value - revealed.value * slotMs.value
    const entry = offset < timing.value.entry
    const length = entry ? timing.value.entry : timing.value.play
    const leftMs = Math.max(0, (entry ? timing.value.entry : slotMs.value) - offset)
    const stake = stakeOf(revealed.value)
    return {
      detail: liveDetail(entry, round, stake),
      left: leftMs / length,
      level: round.tier,
      round: revealed.value + 1,
      seconds: Math.ceil(leftMs / 1000),
      state: entry ? ('entry' as const) : ('play' as const),
      verdict: verdictOf(round.tier),
    }
  })

  const entryTitle = computed(() => {
    if (!live.value) {
      return ''
    }
    if (live.value.state === 'play') {
      return t('Round %s is in play', [live.value.round])
    }
    return live.value.level === 'bad'
      ? t('Round %s: dangerous, not recommended to bet', [live.value.round])
      : t('Round %s: %s, bet now', [live.value.round, rounds.value[live.value.round - 1]?.action ?? ''])
  })

  const cards = computed(() =>
    rounds.value.map((round, index) => {
      const state = cardState(index)
      const stake = stakeOf(index)
      return {
        ...round,
        left: cardLeft(state, index),
        progress: cardProgress(index),
        stake: stakeText(stake),
        state,
        timer: cardTimer(state, index),
        verdict: verdictOf(round.tier),
        win: winOf(round, stake),
      }
    }),
  )

  /** What to bet in the game's terms: a roulette spot, a Plinko risk, a dice line or a cash-out. */
  function actionOf(bet: PredictorBet, chance: number, index: number): string {
    if (bet.roulette) {
      return rouletteText(getRouletteSpot(bet.roulette, seed.value + 101 * (index + 1)))
    }
    if (bet.plinko) {
      return t('%s · 12 rows', [labLabels.target(labGame.value, { id: bet.id, plinko: bet.plinko })])
    }
    if (labGame.value.round === 'dice') {
      return t('Roll under %s', [formatNumber(chance * 100, 2)])
    }
    return t('Cash out at ×%s', [formatNumber(bet.multiplier, 2)])
  }

  /** Share of the current phase still left for the round's own small timer, 0..1. */
  function cardLeft(state: CardState, index: number): number {
    const offset = elapsed.value - index * slotMs.value
    if (state === 'entry') {
      return Math.max(0, 1 - offset / timing.value.entry)
    }
    if (state === 'play') {
      return Math.max(0, 1 - (offset - timing.value.entry) / timing.value.play)
    }
    return state === 'done' ? 0 : 1
  }

  /** How much of the round's own slot (entry + play) has run, 0..1. */
  function cardProgress(index: number): number {
    if (index < revealed.value) {
      return 1
    }
    return phase.value === 'live'
      ? Math.min(1, Math.max(0, (elapsed.value - index * slotMs.value) / slotMs.value))
      : 0
  }

  function cardState(index: number): CardState {
    if (index < revealed.value) {
      return 'done'
    }
    if (index === revealed.value && live.value) {
      return live.value.state
    }
    return 'wait'
  }

  // Each card counts down to its own entry window, then to the end of the entry and of the round itself.
  function cardTimer(state: CardState, index: number): string {
    if (state === 'done') {
      return t('Finished')
    }
    if (phase.value !== 'live') {
      return ''
    }
    const offset = elapsed.value - index * slotMs.value
    if (state === 'entry') {
      return t('Entry · %s', [clock(timing.value.entry - offset)])
    }
    if (state === 'play') {
      return t('In play · %s', [clock(slotMs.value - offset)])
    }
    return t('Starts in %s', [clock(-offset)])
  }

  function chanceOf(target: LabTarget): number {
    return getTargetChance(labGame.value, target, primary.value.rtp)
  }

  function clock(ms: number): string {
    const seconds = Math.max(0, Math.ceil(ms / 1000))
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
  }

  function frame(): void {
    now.value = Date.now()
    if (now.value - liveStart.value >= ROUNDS * slotMs.value) {
      skipLive()
      return
    }
    frameId = requestAnimationFrame(frame)
  }

  function goLive(): void {
    track({ event: 'forecast_try', game: form.game })
    stopTimer()
    liveStart.value = Date.now()
    now.value = liveStart.value
    phase.value = 'live'
    frameId = requestAnimationFrame(frame)
  }

  function liveDetail(
    entry: boolean,
    round: { chance: number; tier: BetTier },
    stake: number | undefined,
  ): string {
    if (!entry) {
      return t('The result is in %s: the forecast does not know it.', [labGame.value.title])
    }
    if (round.tier === 'bad') {
      return t('Long shot: %s chance. Skip it or bet less.', [formatPercent(round.chance, 1)])
    }
    const current = rounds.value[revealed.value]
    return t('Bet %s · win %s · chance %s', [
      stakeText(stake),
      current ? winOf(current, stake) : '',
      formatPercent(round.chance, 1),
    ])
  }

  function playRound(): void {
    const path = ownVersion.value?.path
    if (path) {
      spinarium.openHere(path, `forecast_${labGame.value.id}`)
    }
  }

  function rouletteText(spot: RouletteSpot): string {
    const first = spot.numbers[0] ?? 0
    const last = spot.numbers.at(-1) ?? 0
    switch (spot.type) {
      case 'corner':
        return t('Corner %s', [spot.numbers.join('-')])
      case 'dozen':
        return spot.column ? t('Column %s', [spot.column]) : t('Dozen %s–%s', [first, last])
      case 'even':
        return {
          black: t('Black'),
          even: t('Even'),
          high: t('19–36'),
          low: t('1–18'),
          odd: t('Odd'),
          red: t('Red'),
        }[spot.side ?? 'red']
      case 'sixline':
        return t('Six line %s–%s', [first, last])
      case 'split':
        return t('Split %s', [spot.numbers.join('-')])
      case 'straight':
        return t('Number %s', [first])
      case 'street':
        return t('Street %s–%s', [first, last])
      // no default
    }
  }

  function searchId(strategy: StrategyId, target: LabTarget): string {
    return `${strategy}:${target.id}`
  }

  function skip(): void {
    skipHistory?.()
    search.skip()
  }

  function skipLive(): void {
    stopTimer()
    phase.value = 'result'
  }

  /**
   * Stake of a round in base units when it does not depend on results the forecast cannot know: the strategy's
   * opening bet, or every bet of a flat one. Later bets of a progression follow the outcomes in the game.
   */
  function stakeOf(index: number): number | undefined {
    return index === 0 || tactic.value === 'flat' ? createBettor(tactic.value, 1).nextBet() : undefined
  }

  function stakeText(stake: number | undefined): string {
    return stake === undefined
      ? t('from %s', [money(createBettor(tactic.value, 1).nextBet() * form.bet)])
      : money(stake * form.bet)
  }

  async function start(): Promise<void> {
    if (cooldown.left(form.game, Date.now()) > 0) {
      return
    }
    stopTimer()
    cooldown.mark(form.game, Date.now())
    track({ event: 'forecast_run', game: form.game })
    rootRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    seed.value = getRandomSeed()
    runKey.value += 1
    planResult.value = undefined
    search.results.value = []

    phase.value = 'history'
    const target = defaultTarget.value
    const config = getLabConfig(
      labGame.value,
      {
        budget: 100,
        game: form.game,
        goal: 'long',
        seed: seed.value,
        sessions: 1,
        strategy: 'flat',
        target: target.id,
      },
      primary.value.rtp,
    )
    history.value = drawRounds(config.target, seed.value, HISTORY)
    await wait(HISTORY_MS)

    phase.value = 'test'
    await search.run(
      ALL_TACTICS.flatMap((strategy) =>
        labGame.value.targets.map((item) => ({
          config: getLabConfig(
            labGame.value,
            {
              budget: 100,
              game: form.game,
              goal: 'long',
              seed: seed.value + 1,
              sessions: RUNS,
              strategy,
              target: item.id,
            },
            primary.value.rtp,
            ROUNDS,
          ),
          id: searchId(strategy, item),
        })),
      ),
      TEST_MS,
    )
    if (phase.value !== 'test') {
      return
    }
    building.value = true
    // Let the "building" state paint before the plan search takes the main thread for a moment.
    await wait(60)
    planResult.value = buildPlan({
      bankroll: 100,
      bets: bets.value.map((bet) => ({ target: bet.target, tier: bet.tier })),
      seed: seed.value + 2,
      sessions: PLAN_SESSIONS,
      strategy: tactic.value,
      tiers: PLAN_TIERS,
    })
    building.value = false
    if (phase.value === 'test') {
      goLive()
    }
  }

  function stepState(index: number, current: number): 'active' | 'done' | 'todo' {
    if (index < current || phase.value === 'result') {
      return 'done'
    }
    return index === current ? 'active' : 'todo'
  }

  function stopLive(): void {
    stopTimer()
    phase.value = 'idle'
  }

  function stopTimer(): void {
    cancelAnimationFrame(frameId)
    frameId = 0
  }

  /** A lab page id (aviator) stands for its own Spinarium Original (Aviaspin). */
  function toAlias(id: string | undefined): string | undefined {
    return id ? getPredictorGame(id)?.alias : undefined
  }

  function verdictOf(tier: BetTier): string {
    switch (tier) {
      case 'bad':
        return t('Not recommended')
      case 'fair':
        return t('Risky')
      case 'good':
        return t('Recommended')
      // no default
    }
  }

  async function wait(ms: number): Promise<void> {
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, ms)
      skipHistory = () => {
        clearTimeout(timer)
        resolve()
      }
    })
    skipHistory = null
  }

  /** What a hit adds to the stake; for Plinko the top slot. A progression's later stakes start from its first. */
  function winOf(round: { multiplier: number; upTo: boolean }, stake: number | undefined): string {
    const base = stake ?? createBettor(tactic.value, 1).nextBet()
    const win = signedMoney(base * (round.multiplier - 1) * form.bet)
    if (round.upTo) {
      return t('up to %s', [win])
    }
    return stake === undefined ? t('from %s', [win]) : win
  }

  watch(
    () => props.game,
    (value) => {
      const alias = toAlias(value)
      if (alias) {
        form.game = alias
        stopLive()
      }
    },
  )

  onMounted(() => {
    cooldown.restore()
    wallNow.value = Date.now()
    wallTimer = setInterval(() => {
      wallNow.value = Date.now()
    }, 1000)
  })

  onBeforeUnmount(() => {
    stopTimer()
    clearInterval(wallTimer)
  })
</script>

<style module>
  .root {
    display: grid;
    scroll-margin-top: 88px;
  }

  /* Before a run: the form on the left, what a forecast is made of on the right. */
  .idle {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    align-items: stretch;
    gap: 32px;

    @media (max-width: 1024px) {
      grid-template-columns: minmax(0, 1fr);
      gap: 20px;
    }
  }

  .preview {
    display: grid;
    align-content: space-between;
    gap: 18px;
    padding: 24px;

    @media (max-width: 600px) {
      gap: 14px;
      padding: 16px;
      border-radius: 20px;
    }
  }

  .previewRounds {
    display: grid;
    grid-template-columns: repeat(10, minmax(0, 1fr));
    gap: 6px;

    li {
      display: grid;
      aspect-ratio: 1;
      place-items: center;
      border-radius: 12px;
      background: color-mix(in srgb, var(--tone) 16%, transparent);
      box-shadow: inset 0 -2px 0 var(--tone);
      color: var(--tone);
      font-variant-numeric: tabular-nums;
    }

    @media (max-width: 600px) {
      gap: 4px;

      li {
        border-radius: 8px;
      }
    }
  }

  .previewMix {
    display: grid;
    gap: 8px;
    color: var(--lab-muted);

    li {
      display: flex;
      align-items: baseline;
      gap: 10px;
    }

    strong {
      flex: none;
      min-width: 16px;
      color: var(--tone);
      font-size: 18px;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
    }
  }

  .previewFacts {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
    padding-top: 18px;
    border-top: 1px solid var(--lab-line-soft);

    div {
      display: flex;
      flex-direction: column-reverse;
      gap: 2px;
      min-width: 0;
    }

    dt {
      color: var(--lab-faint);
    }

    dd {
      color: var(--lab-text);
      font-variant-numeric: tabular-nums;
    }
  }

  .panel {
    display: grid;
    align-content: start;
    gap: 16px;

    > * {
      min-width: 0;
    }

    @media (max-width: 600px) {
      gap: 10px;
    }
  }

  .fields {
    display: grid;
    gap: 14px 18px;
  }

  /* The run button takes the whole width of the form; its note sits under it. */
  .submit {
    display: grid;
    gap: 10px;

    > span {
      color: var(--lab-faint);
      text-align: center;
    }
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 16px;

    > span {
      color: var(--lab-faint);
    }
  }

  .actions {
    gap: 8px;
  }

  .run:disabled,
  .ghost:disabled {
    cursor: not-allowed;
    opacity: 0.55;
    box-shadow: none;
  }

  .run {
    width: 100%;
    min-height: 60px;
    padding: 0 28px;
    border-radius: 16px;

    @media (max-width: 600px) {
      padding: 0 20px;
    }
  }

  .runShort {
    display: none;
  }

  @media (max-width: 600px) {
    .runLong {
      display: none;
    }

    .runShort {
      display: inline;
    }
  }

  /* Header: cover, stage and title, one action on the right. */
  .head {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;

    @media (max-width: 600px) {
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 10px;
    }
  }

  .headCover {
    flex: none;
    width: 44px;
    height: 44px;
    border-radius: 12px;
    object-fit: cover;

    /* On a phone the title names the game; the room goes to the stage and the action. */
    @media (max-width: 600px) {
      display: none;
    }
  }

  .headText {
    display: grid;
    gap: 2px;
    min-width: 0;
  }

  .title {
    color: var(--lab-text);
  }

  .model {
    color: var(--lab-faint);
  }

  .eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--lab-accent);
    text-transform: uppercase;

    i {
      flex: none;
      width: 8px;
      height: 8px;
      border-radius: 999px;
      background: var(--lab-accent);
    }
  }

  .eyebrow[data-live] i {
    animation: pulse 1.2s ease-in-out infinite;
  }

  .ghost {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 40px;
    padding: 0 14px;
    border: 1px solid var(--lab-line);
    border-radius: 12px;
    color: var(--lab-text);
    white-space: nowrap;

    @media (max-width: 600px) {
      min-height: 36px;
      padding: 0 12px;
    }
  }

  /* Stages of the run, shown only while the history and the strategies are read. */
  .steps {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;

    li {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      color: var(--lab-faint);
      transition: color 0.3s ease;
    }

    li + li::before {
      width: 16px;
      height: 1px;
      background: var(--lab-line);
      content: '';
    }

    li[data-state='active'] {
      color: var(--lab-text);
    }

    li[data-state='done'] {
      color: var(--lab-muted);
    }
  }

  .stepNum {
    display: grid;
    flex: none;
    place-items: center;
    width: 20px;
    height: 20px;
    border-radius: 999px;
    background: var(--lab-raised);
  }

  li[data-state='active'] .stepNum {
    background: var(--lab-accent-fill);
    color: var(--lab-ink);
  }

  li[data-state='done'] .stepNum {
    background: var(--lab-accent-soft);
    color: var(--lab-accent);
  }

  @media (max-width: 600px) {
    li[data-state='todo'] .stepTitle {
      display: none;
    }
  }

  .stage {
    display: grid;
    gap: 12px;
    animation: fade 0.3s ease-out;

    > p,
    > span {
      color: var(--lab-muted);
    }
  }

  .facts {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 28px;

    div {
      display: grid;
    }

    dt {
      color: var(--lab-faint);
    }

    dd {
      color: var(--lab-text);
      font-variant-numeric: tabular-nums;
    }
  }

  .targets {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0 28px;

    li {
      display: grid;
      grid-template-columns: 200px minmax(0, 1fr) 56px;
      align-items: center;
      gap: 12px;
      padding: 7px 10px;
      border-top: 1px solid var(--lab-line-soft);
      color: var(--lab-muted);
      transition:
        background 0.3s ease,
        box-shadow 0.3s ease;
    }

    li[data-best] {
      background: var(--lab-raised);
      color: var(--lab-text);
      box-shadow: inset 2px 0 0 var(--lab-accent);
    }

    small {
      margin-left: 6px;
      color: var(--lab-faint);
    }

    strong {
      color: var(--lab-text);
      text-align: right;
      font-variant-numeric: tabular-nums;
    }

    li[data-best] strong {
      color: var(--lab-gain);
    }

    @media (max-width: 1024px) {
      grid-template-columns: minmax(0, 1fr);
    }

    @media (max-width: 600px) {
      li {
        grid-template-columns: minmax(0, 1fr) 64px 48px;
        gap: 10px;
        padding: 6px 4px;
      }
    }
  }

  .track {
    overflow: hidden;
    height: 6px;
    border-radius: 999px;
    background: var(--lab-line);

    span {
      display: block;
      height: 100%;
      border-radius: inherit;
      background: var(--lab-accent);
      transition: width 0.6s ease;
    }
  }

  /* Summary: the chance, the AI pick with its bet line and the key numbers in one row. */
  .summary {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas: 'share plan stats';
    align-items: center;
    gap: 10px 24px;
    animation: fade 0.3s ease-out;

    @media (max-width: 1024px) {
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas:
        'share stats'
        'plan stats';
    }

    @media (max-width: 600px) {
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas:
        'share'
        'plan'
        'stats';
    }
  }

  .share {
    display: flex;
    grid-area: share;
    align-items: center;
    gap: 12px;

    strong {
      flex: none;
      color: var(--lab-gain);
      font-variant-numeric: tabular-nums;
    }

    span {
      max-width: 176px;
      color: var(--lab-muted);
    }

    @media (max-width: 1024px) {
      span {
        max-width: none;
      }
    }
  }

  .plan {
    display: grid;
    grid-area: plan;
    gap: 6px;
    min-width: 0;
    padding-left: 24px;
    border-left: 1px solid var(--lab-line-soft);

    > span {
      color: var(--lab-muted);
    }

    @media (max-width: 1024px) {
      padding-left: 0;
      border-left: 0;
    }
  }

  .planHead {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 10px;

    > span:last-child {
      color: var(--lab-muted);
    }
  }

  .pick {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 10px;
    border-radius: 999px;
    background: var(--lab-accent-soft);
    color: var(--lab-text);
  }

  .stats {
    display: grid;
    grid-area: stats;
    gap: 2px;
    min-width: 210px;
    padding-left: 24px;
    border-left: 1px solid var(--lab-line-soft);

    div {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 16px;
    }

    dt {
      color: var(--lab-faint);
    }

    dd {
      color: var(--lab-text);
      font-variant-numeric: tabular-nums;
    }

    @media (max-width: 600px) {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
      min-width: 0;
      padding: 10px 0 0;
      border-top: 1px solid var(--lab-line-soft);
      border-left: 0;

      div {
        flex-direction: column-reverse;
        align-items: flex-start;
        justify-content: flex-end;
        gap: 0;
      }
    }
  }

  .notice {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    color: var(--lab-muted);
  }

  .noticeIcon {
    flex: none;
    color: var(--lab-warn);
  }

  /* The round open right now: a thin gold line on the left, no box. */
  .entry {
    --tone: var(--lab-accent);

    position: relative;
    overflow: hidden;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 14px 10px 12px;
    border-left: 2px solid var(--lab-accent);
    border-radius: 0 12px 12px 0;
    background: var(--lab-raised);
    animation: fade 0.3s ease-out;
  }

  .entryText {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px 12px;
    min-width: 0;

    > strong {
      color: var(--lab-text);
    }

    @media (max-width: 600px) {
      display: grid;
      gap: 2px;
    }
  }

  .entryDetail {
    color: var(--lab-muted);
  }

  .entryRing {
    --left: 100%;

    position: relative;
    display: grid;
    flex: none;
    place-items: center;
    width: 36px;
    height: 36px;

    &::before {
      position: absolute;
      inset: 0;
      border-radius: 999px;
      background: conic-gradient(var(--lab-accent) var(--left), var(--lab-line) 0);
      mask: radial-gradient(farthest-side, transparent calc(100% - 4px), #000000 calc(100% - 4px));
      content: '';
    }

    strong {
      position: relative;
      color: var(--lab-text);
      font-variant-numeric: tabular-nums;
    }
  }

  .entryBar {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    height: 2px;
    background: var(--lab-accent);
    transform-origin: left;
    will-change: transform;
  }

  .entryKicker {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--tone);
    text-transform: uppercase;

    i {
      width: 6px;
      height: 6px;
      border-radius: 999px;
      background: currentcolor;
      animation: pulse 1.2s ease-in-out infinite;
    }
  }

  .entry[data-state='play'] .entryKicker {
    color: var(--lab-muted);
  }

  /* Rounds: compact cards on desktop, a list of thin rows on tablet and mobile. */
  .cards {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 8px;

    @media (max-width: 1024px) {
      grid-template-rows: repeat(5, auto);
      grid-template-columns: repeat(2, minmax(0, 1fr));
      grid-auto-flow: column;
      gap: 0 24px;
      border-bottom: 1px solid var(--lab-line-soft);
    }

    @media (max-width: 600px) {
      grid-template-rows: none;
      grid-template-columns: minmax(0, 1fr);
      grid-auto-flow: row;
    }
  }

  .card {
    --tone: var(--lab-faint);

    position: relative;
    overflow: hidden;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-areas:
      'num timer'
      'main main'
      'ring money'
      'play play';
    align-items: center;
    gap: 8px;
    padding: 10px 12px 12px;
    border-radius: 14px;
    background: var(--lab-raised);
    animation: rise 0.35s ease-out backwards;
    transition:
      opacity 0.3s ease,
      box-shadow 0.3s ease;

    @media (max-width: 1024px) {
      grid-template-columns: 18px 36px minmax(0, 1fr) auto auto;
      grid-template-areas:
        'num ring main timer play'
        'num ring main money play';
      gap: 2px 10px;
      padding: 6px;
      border-top: 1px solid var(--lab-line-soft);
      border-radius: 0;
      background: none;
    }
  }

  .card[data-level='good'],
  .preview [data-level='good'],
  .legend [data-level='good'],
  .entry[data-level='good'] {
    --tone: var(--lab-gain);
  }

  .card[data-level='fair'],
  .preview [data-level='fair'],
  .legend [data-level='fair'],
  .entry[data-level='fair'] {
    --tone: var(--lab-warn);
  }

  .card[data-level='bad'],
  .preview [data-level='bad'],
  .legend [data-level='bad'],
  .entry[data-level='bad'] {
    --tone: var(--lab-loss);
  }

  /* The tier shows in the ring and the verdict; the round in progress gets a gold line. */
  .card[data-state='entry'],
  .card[data-state='play'] {
    box-shadow: inset 0 2px 0 var(--lab-accent);

    @media (max-width: 1024px) {
      background: var(--lab-raised);
      box-shadow: inset 2px 0 0 var(--lab-accent);
    }
  }

  .card[data-state='done'] {
    opacity: 0.5;
  }

  .num {
    grid-area: num;
    color: var(--lab-muted);
  }

  .numShort {
    display: none;
    font-variant-numeric: tabular-nums;
  }

  @media (max-width: 1024px) {
    .num {
      text-align: center;
    }

    .numLabel {
      position: absolute;
      overflow: hidden;
      width: 1px;
      height: 1px;
      white-space: nowrap;
      clip-path: inset(50%);
    }

    .numShort {
      display: block;
    }
  }

  .main {
    display: grid;
    grid-area: main;
    min-width: 0;

    strong {
      color: var(--lab-text);
    }
  }

  .verdict {
    color: var(--tone);
    text-transform: uppercase;
  }

  .pays {
    color: var(--lab-faint);
  }

  .timer {
    display: inline-flex;
    grid-area: timer;
    align-items: center;
    justify-self: end;
    gap: 5px;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--lab-raised);
    color: var(--lab-muted);
    white-space: nowrap;
    font-variant-numeric: tabular-nums;

    i {
      --left: 100%;

      flex: none;
      width: 10px;
      height: 10px;
      border-radius: 999px;
      background: conic-gradient(currentcolor var(--left), var(--lab-line) 0);
    }

    @media (max-width: 1024px) {
      align-self: end;
    }
  }

  .card[data-state='entry'] .timer {
    background: var(--lab-accent);
    color: var(--lab-ink);
  }

  .ring {
    --share: 0%;

    position: relative;
    display: grid;
    grid-area: ring;
    place-items: center;
    width: 36px;
    height: 36px;

    &::before {
      position: absolute;
      inset: 0;
      border-radius: 999px;
      background: conic-gradient(var(--tone) var(--share), var(--lab-line) 0);
      mask: radial-gradient(farthest-side, transparent calc(100% - 4px), #000000 calc(100% - 4px));
      content: '';
    }

    span {
      position: relative;
      color: var(--lab-text);
    }
  }

  .card[data-state='play'] .ring {
    animation: pulse 1.2s ease-in-out infinite;
  }

  .money {
    display: grid;
    grid-area: money;
    justify-self: end;

    div {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
    }

    dt {
      color: var(--lab-faint);
    }

    dd {
      color: var(--lab-text);
      text-align: right;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }

    @media (max-width: 1024px) {
      align-self: start;

      div {
        justify-content: flex-end;
      }

      dt {
        position: absolute;
        overflow: hidden;
        width: 1px;
        height: 1px;
        white-space: nowrap;
        clip-path: inset(50%);
      }
    }
  }

  .win {
    color: var(--lab-gain) !important;
  }

  /* Play right from the round: a gold button in the card, a round one at the end of the row on narrow screens. */
  .play {
    position: relative;
    z-index: 1;
    display: inline-flex;
    grid-area: play;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 36px;
    padding: 0 12px;
    border-radius: 10px;
    background: var(--lab-accent-fill);
    color: var(--lab-ink);
    cursor: pointer;
    transition: filter 0.15s ease;

    &:hover {
      filter: brightness(1.06);
    }

    @media (max-width: 1024px) {
      width: 40px;
      height: 40px;
      min-height: 0;
      padding: 0;
      border-radius: 999px;
    }
  }

  .playLabel {
    @media (max-width: 1024px) {
      display: none;
    }
  }

  .entryPlay {
    position: relative;
    z-index: 1;
    margin-left: auto;
  }

  .progress {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    height: 2px;
    background: var(--lab-accent);
    transform: scaleX(0);
    transform-origin: left;
    will-change: transform;
  }

  .card[data-state='done'] .progress {
    display: none;
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 14px;
    color: var(--lab-faint);

    li[data-level] {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: var(--lab-muted);
    }

    li[data-level]::before {
      width: 6px;
      height: 6px;
      border-radius: 999px;
      background: var(--tone);
      content: '';
    }
  }

  .result {
    color: var(--lab-muted);
    animation: fade 0.3s ease-out;
  }

  /* The way to the game over the whole width, the quiet actions under it. */
  .bottom {
    display: grid;
    gap: 12px;

    > * {
      min-width: 0;
    }
  }

  .bottom:empty {
    display: none;
  }

  .foot {
    color: var(--lab-faint);
  }

  @media (prefers-reduced-motion: reduce) {
    .entryKicker i,
    .eyebrow[data-live] i,
    .card[data-state='play'] .ring {
      animation: none;
    }
  }

  @keyframes pulse {
    50% {
      opacity: 0.3;
    }
  }

  @keyframes fade {
    from {
      opacity: 0;
    }

    to {
      opacity: 1;
    }
  }

  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(8px);
    }

    to {
      opacity: 1;
      transform: none;
    }
  }
</style>
