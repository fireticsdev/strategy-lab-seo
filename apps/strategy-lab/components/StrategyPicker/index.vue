<template>
  <section
    ref="rootRef"
    :class="$style.root"
    data-testid="strategy-picker"
  >
    <form
      v-if="phase === 'idle'"
      :class="$style.panel"
      @submit.prevent="submit"
    >
      <LabGameSelect
        v-if="!props.lockGame"
        v-model="selected"
        testid="strategy-picker-game"
      />
      <LabRunBar
        :label="t('Find the best strategy')"
        :hint="t('About 10 seconds')"
        testid="strategy-picker-run"
      >
        <LabSelectField
          v-model="form.budget"
          :label="t('Budget')"
          :value="money(form.budget)"
          testid="strategy-picker-budget-select"
        >
          <template #default="{ close }">
            <LabAmountField
              v-model="form.budget"
              bare
              :label="t('Budget')"
              :presets="LAB_BUDGETS"
              :min="LAB_BUDGET_LIMITS.min"
              :max="LAB_BUDGET_LIMITS.max"
              testid="strategy-picker-budget"
              @done="close"
            />
          </template>
        </LabSelectField>
        <LabSelectField
          v-model="form.goal"
          :label="t('Goal')"
          :options="goalOptions"
          testid="strategy-picker-goal"
        />
      </LabRunBar>
    </form>

    <div
      v-else-if="phase !== 'done'"
      :class="$style.panel"
      aria-live="polite"
    >
      <header :class="$style.head">
        <div class="flex min-w-0 flex-col gap-1">
          <span
            class="text-title-2xs"
            :class="$style.eyebrow"
          >
            <i aria-hidden="true"></i>
            {{ phase === 'search' ? t('AI is testing strategies') : t('Checking the top 3 on new sessions') }}
          </span>
          <h3 class="text-title-lg">
            {{ labGame.title }} · {{ money(form.budget) }} · {{ labLabels.goal(form.goal) }}
          </h3>
        </div>
        <button
          type="button"
          class="text-body-strong-xs"
          :class="$style.ghost"
          @click="search.skip()"
        >
          {{ t('Skip to the result') }}
        </button>
      </header>
      <div :class="$style.meter">
        <span :style="{ width: `${progress * 100}%` }"></span>
      </div>
      <div
        class="text-body-xs"
        :class="$style.counters"
      >
        <span>
          {{ t('%s of %s strategies', [formatNumber(searchResults.length), formatNumber(cells.length)]) }}
        </span>
        <span>{{ t('%s sessions played', [formatNumber(sessionsPlayed)]) }}</span>
      </div>
      <div :class="$style.board">
        <div
          :class="$style.matrix"
          :style="{ gridTemplateColumns: `minmax(92px, auto) repeat(${labGame.targets.length}, minmax(0, 1fr))` }"
          role="img"
          :aria-label="t('Strategies tested so far')"
        >
          <span></span>
          <span
            v-for="target in labGame.targets"
            :key="target.id"
            class="text-body-2xs"
            :class="$style.colHead"
          >
            {{ labLabels.target(labGame, target) }}
          </span>
          <template
            v-for="tactic in ALL_TACTICS"
            :key="tactic"
          >
            <span
              class="text-body-2xs"
              :class="$style.rowHead"
            >
              {{ labels.strategy(tactic) }}
            </span>
            <span
              v-for="target in labGame.targets"
              :key="`${tactic}-${target.id}`"
              class="text-body-strong-2xs"
              :class="$style.cell"
              :data-done="resultOf(tactic, target.id) ? true : undefined"
              :data-best="leader?.id === cellId(tactic, target.id) || undefined"
              :data-scale="scaleOf(tactic, target.id)"
              :style="cellStyle(tactic, target.id)"
            >
              {{
                resultOf(tactic, target.id) ? formatPercent(resultOf(tactic, target.id)?.goalShare ?? 0, 0) : ''
              }}
            </span>
          </template>
        </div>
        <aside :class="$style.side">
          <div
            v-if="leader"
            :class="$style.leader"
            data-testid="strategy-picker-leader"
          >
            <span
              class="text-body-2xs"
              :class="$style.leaderLabel"
            >
              {{ t('Leader so far') }}
            </span>
            <Transition
              mode="out-in"
              :enterFromClass="$style.swapFrom"
              :enterActiveClass="$style.swapActive"
            >
              <div
                :key="leader.id"
                :class="$style.leaderRow"
              >
                <span class="flex min-w-0 flex-col gap-0.5">
                  <strong class="truncate text-title-sm">{{ labels.strategy(leader.tactic) }}</strong>
                  <span class="text-body-2xs">
                    {{ t('Bet in the game:') }}
                    {{ labLabels.target(labGame, getLabTarget(labGame, leader.target)) }}
                  </span>
                </span>
                <span :class="$style.leaderShare">
                  <strong
                    class="text-title-lg"
                    :class="$style.gain"
                  >
                    {{ formatPercent(leader.goalShare, 1) }}
                  </strong>
                  <span class="text-body-2xs">{{ labLabels.goalShare(form.goal, form.budget) }}</span>
                </span>
              </div>
            </Transition>
          </div>
        </aside>
      </div>
    </div>

    <div
      v-else
      :class="$style.panel"
    >
      <header :class="$style.head">
        <div class="flex min-w-0 flex-col gap-1">
          <span
            class="text-title-2xs"
            :class="$style.eyebrow"
          >
            {{ t('Best strategies') }}
          </span>
          <h3 class="text-title-lg">
            {{ labGame.title }} · {{ money(form.budget) }} · {{ labLabels.goal(form.goal) }}
          </h3>
        </div>
      </header>
      <ol :class="$style.cards">
        <li
          v-for="(item, index) in finals"
          :key="item.id"
          :class="$style.card"
          :data-first="index === 0 || undefined"
        >
          <span
            class="text-title-2xs"
            :class="$style.rank"
          >
            {{ index === 0 ? t('Best strategy') : `#${index + 1}` }}
          </span>
          <strong
            class="text-title-md"
            :class="$style.cardName"
          >
            {{ labels.strategy(item.tactic) }}
          </strong>
          <LazyLabTacticMoves
            :tactic="item.tactic"
            dense
          />
          <span
            class="text-body-xs"
            :class="$style.chip"
          >
            {{ t('Bet in the game:') }}
            <b class="text-body-strong-xs">{{ labLabels.target(labGame, getLabTarget(labGame, item.target)) }}</b>
          </span>
          <div :class="$style.share">
            <strong class="text-display-xs">{{ formatPercent(item.goalShare, 1) }}</strong>
            <span class="text-body-xs">{{ labLabels.goalShare(form.goal, form.budget) }}</span>
          </div>
          <div
            v-if="ownVersion && item.ownShare !== undefined"
            :class="$style.own"
          >
            <img
              :src="ownVersion.cover"
              alt=""
              width="32"
              height="32"
            />
            <span class="text-body-xs">
              {{
                t('In %s (%s, RTP %s)', [
                  ownVersion.title,
                  labLabels.provider(ownVersion),
                  formatPercent(ownVersion.rtp, 1),
                ])
              }}
            </span>
            <strong class="text-title-sm">{{ formatPercent(item.ownShare, 1) }}</strong>
          </div>
          <div
            :class="$style.cardActions"
            :data-single="!canPlay || undefined"
          >
            <button
              type="button"
              class="lab-btn lab-btn--ghost"
              :data-testid="`strategy-picker-guide-${item.tactic}`"
              @click="tacticSheet.open(item.tactic, sheetGame)"
            >
              <BrickIcon
                name="book"
                class="size-4"
              />
              {{ t('Instruction') }}
            </button>
            <button
              v-if="canPlay"
              type="button"
              class="lab-btn"
              :data-testid="`strategy-picker-play-${item.tactic}`"
              @click="play"
            >
              <BrickIcon
                name="play-fill"
                class="size-4"
              />
              {{ t('Play %s', [ctaVersion?.title ?? labGame.title]) }}
            </button>
          </div>
        </li>
      </ol>
      <p
        v-if="canPlay && ctaVersion && ctaVersion.id !== primary.id"
        class="text-body-xs"
        :class="$style.foot"
        data-testid="strategy-picker-similar"
      >
        {{
          t('The button opens %s, a similar game at RTP %s. The numbers above are for %s at RTP %s.', [
            ctaVersion.title,
            formatPercent(ctaVersion.rtp, 1),
            primary.title,
            formatPercent(primary.rtp, 1),
          ])
        }}
      </p>
      <p
        class="text-body-2xs"
        :class="$style.foot"
      >
        {{
          t('Simulation: %s sessions per strategy in the search, %s in the final check · RTP %s · seed %s', [
            formatNumber(SEARCH_SESSIONS),
            formatNumber(FINAL_SESSIONS),
            formatPercent(primary.rtp, 1),
            LAB_SEED,
          ])
        }}
      </p>
      <div :class="$style.actions">
        <button
          type="button"
          class="text-body-strong-sm"
          :class="$style.again"
          data-testid="strategy-picker-again"
          @click="again"
        >
          <BrickIcon
            name="refresh"
            class="size-4"
          />
          {{ t('Another AI strategy') }}
        </button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
  // AI strategy picker: every betting system × every bet target of one game runs on simulated sessions
  // (workers/search.worker.ts); the matrix fills as each result arrives. The top 3 are checked again on new
  // sessions in the game and in its Spinarium or PoggiPlay counterpart, so both numbers are measured. Any
  // catalogue game can be picked (components/GameSelect).
  import type { SearchItem, SearchResult } from '@/workers/search.worker'

  import {
    ALL_TACTICS,
    getLabConfig,
    getLabTarget,
    getOwnVersion,
    getPrimary,
    LAB_BUDGET_LIMITS,
    LAB_BUDGETS,
    LAB_CHECK_SESSIONS,
    LAB_GOALS,
    LAB_SEARCH_SESSIONS,
    LAB_SEED,
    type LabGame,
    type LabGoal,
    type LabPlan,
  } from '@/data/lab'
  import { getDefaultGame } from '@/data/popular'
  import { type StrategyId } from '@/data/site'
  import { getScaleRange, getScaleTone, type ScaleTone } from '@/utils/scale'

  interface Cell {
    goalShare: number
    id: string
    tactic: StrategyId
    target: string
  }

  interface FinalCell extends Cell {
    ownShare?: number
  }

  const props = withDefaults(
    defineProps<{
      /** Start the search as soon as the picker is on screen (links from the game sheet). */
      autorun?: boolean
      /** Budget in USD to start with (the /picker query). */
      budget?: number
      /** Game to start with; any catalogue game can be picked unless lockGame. */
      game?: LabGame
      /** Goal to start with (the /picker query). */
      goal?: LabGoal
      /** Game pages: the game is fixed. */
      lockGame?: boolean
      /** Home page: the button opens /picker with the chosen game, budget and goal, where the search runs. */
      openPage?: boolean
    }>(),
    { autorun: false, budget: 100, game: undefined, goal: 'half', lockGame: false, openPage: false },
  )
  const SEARCH_SESSIONS = LAB_SEARCH_SESSIONS
  const FINAL_SESSIONS = LAB_CHECK_SESSIONS
  const SEARCH_MS = 9000
  const CHECK_MS = 2500

  const { localePath, t } = useLocale()
  const labels = useLabels()
  const labLabels = useLabLabels()
  const { canLinkGames, formatNumber, formatPercent } = useMarket()
  const { money } = useCurrency()
  const { track } = useAnalytics()
  const search = useSearch()
  const spinarium = useSpinarium()
  const tacticSheet = useTacticSheet()
  const rootRef = ref<HTMLElement>()

  const selected = shallowRef<LabGame>(props.game ?? getDefaultGame())
  const form = reactive<{ budget: number; goal: LabGoal }>({
    budget: props.budget,
    goal: props.goal,
  })
  const phase = ref<'check' | 'done' | 'idle' | 'search'>('idle')
  const searchResults = ref<Cell[]>([])
  const finals = ref<FinalCell[]>([])

  const labGame = computed(() => selected.value)
  const primary = computed(() => getPrimary(labGame.value))
  /** The version the top 3 are checked in as well: the Spinarium original, or the recommended counterpart. */
  const ownVersion = computed(() => {
    const own = getOwnVersion(labGame.value)
    if (own && own.id !== primary.value.id) {
      return own
    }
    return labGame.value.versions.find((version) => version.id !== primary.value.id)
  })
  /** Where "try this strategy" leads: the game itself when Spinarium has it, otherwise its Spinarium version. */
  const ctaVersion = computed(() => (primary.value.path ? primary.value : getOwnVersion(labGame.value)))
  const canPlay = computed(() => canLinkGames.value && Boolean(ctaVersion.value?.path))
  /** The strategy sheet opened from a card plays the strategy in this game. */
  const sheetGame = computed(() =>
    canPlay.value && ctaVersion.value?.path
      ? { path: ctaVersion.value.path, target: `strategy_${labGame.value.id}`, title: ctaVersion.value.title }
      : undefined,
  )
  const cells = computed(() =>
    ALL_TACTICS.flatMap((tactic) => labGame.value.targets.map((target) => ({ tactic, target: target.id }))),
  )
  const goalOptions = computed(() => LAB_GOALS.map((value) => ({ label: labLabels.goal(value), value })))

  const leader = computed(() => searchResults.value.toSorted((left, right) => right.goalShare - left.goalShare)[0])
  const progress = computed(() =>
    phase.value === 'check' ? 0.85 + search.progress.value * 0.15 : search.progress.value * 0.85,
  )
  const sessionsPlayed = computed(
    () =>
      searchResults.value.length * SEARCH_SESSIONS +
      (phase.value === 'check' ? search.done.value * FINAL_SESSIONS : 0),
  )

  watch(
    () => search.results.value,
    (results) => {
      if (phase.value === 'search') {
        searchResults.value = results.map((result) => toCell(result))
      }
    },
  )

  function cellId(tactic: StrategyId, target: string): string {
    return `${tactic}|${target}`
  }

  const shareRange = computed(() => getScaleRange(searchResults.value.map((result) => result.goalShare)))

  function again(): void {
    phase.value = 'idle'
    rootRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function cellStyle(tactic: StrategyId, target: string): Record<string, string> {
    const result = resultOf(tactic, target)
    const top = leader.value?.goalShare ?? 0
    if (!result || top <= 0) {
      return {}
    }
    const strength = Math.round(12 + (result.goalShare / top) * 22)
    return { background: `color-mix(in srgb, var(--scale) ${strength}%, transparent)` }
  }

  function plan(tactic: StrategyId, target: string, seed: number, sessions: number): LabPlan {
    return {
      budget: form.budget,
      game: labGame.value.id,
      goal: form.goal,
      seed,
      sessions,
      strategy: tactic,
      target,
    }
  }

  function play(): void {
    const path = ctaVersion.value?.path
    if (path) {
      spinarium.openHere(path, `strategy_${labGame.value.id}`)
    }
  }

  function resultOf(tactic: StrategyId, target: string): Cell | undefined {
    return searchResults.value.find((item) => item.id === cellId(tactic, target))
  }

  /** Green, yellow or red: where the cell sits between the worst and the best strategy tested so far. */
  function scaleOf(tactic: StrategyId, target: string): ScaleTone | undefined {
    const result = resultOf(tactic, target)
    return result ? getScaleTone(result.goalShare, shareRange.value.min, shareRange.value.max) : undefined
  }

  async function start(): Promise<void> {
    track({ event: 'strategy_pick', game: labGame.value.id })
    rootRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    searchResults.value = []
    finals.value = []
    phase.value = 'search'
    const rtp = primary.value.rtp
    const found = await search.run(
      cells.value.map((cell) =>
        toItem(cellId(cell.tactic, cell.target), cell.tactic, cell.target, rtp, LAB_SEED, SEARCH_SESSIONS),
      ),
      SEARCH_MS,
    )
    searchResults.value = found.map((result) => toCell(result))
    const top = searchResults.value.toSorted((left, right) => right.goalShare - left.goalShare).slice(0, 3)

    phase.value = 'check'
    const own = ownVersion.value
    const checks = top.flatMap((cell) => [
      toItem(`main:${cell.id}`, cell.tactic, cell.target, rtp, LAB_SEED + 1, FINAL_SESSIONS),
      ...(own ? [toItem(`own:${cell.id}`, cell.tactic, cell.target, own.rtp, LAB_SEED + 1, FINAL_SESSIONS)] : []),
    ])
    const checked = await search.run(checks, CHECK_MS)
    const share = (id: string): number | undefined => checked.find((result) => result.id === id)?.goalShare
    finals.value = top
      .map((cell) => ({
        ...cell,
        goalShare: share(`main:${cell.id}`) ?? cell.goalShare,
        ownShare: own ? share(`own:${cell.id}`) : undefined,
      }))
      .toSorted((left, right) => right.goalShare - left.goalShare)
    phase.value = 'done'
  }

  async function submit(): Promise<void> {
    if (props.openPage) {
      await navigateTo(
        localePath(
          `/picker?game=${selected.value.id}&budget=${Math.round(form.budget * 100) / 100}&goal=${form.goal}&run=1`,
        ),
      )
      return
    }
    await start()
  }

  function toCell(result: SearchResult): Cell {
    const [tactic, target] = result.id.split('|') as [StrategyId, string]
    return { goalShare: result.goalShare, id: cellId(tactic, target), tactic, target }
  }

  function toItem(
    id: string,
    tactic: StrategyId,
    target: string,
    rtp: number,
    seed: number,
    sessions: number,
  ): SearchItem {
    return { config: getLabConfig(labGame.value, plan(tactic, target, seed, sessions), rtp), id }
  }

  watch(
    () => props.game,
    (value) => {
      if (value) {
        selected.value = value
      }
    },
  )

  onMounted(async () => {
    if (props.autorun) {
      await start()
    }
  })
</script>

<style module>
  .root {
    display: grid;
    scroll-margin-top: 88px;
  }

  .panel {
    display: grid;
    gap: 18px;

    @media (max-width: 600px) {
      gap: 14px;
    }
  }

  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;

    h3 {
      color: var(--lab-text);
    }
  }

  .eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--lab-accent);
    text-transform: uppercase;

    i {
      width: 8px;
      height: 8px;
      border-radius: 999px;
      background: var(--lab-accent);
      animation: pulse 1.2s ease-in-out infinite;
    }
  }

  .ghost {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    padding: 0 14px;
    border: 1px solid var(--lab-line);
    border-radius: 12px;
    color: var(--lab-text);
  }

  .meter {
    overflow: hidden;
    height: 6px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.06);

    span {
      display: block;
      height: 100%;
      background: var(--lab-accent-fill);
      transition: width 0.3s linear;
    }
  }

  .counters {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 18px;
    color: var(--lab-muted);
    font-variant-numeric: tabular-nums;
  }

  .board {
    display: grid;
    grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
    gap: 18px;

    @media (max-width: 860px) {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .matrix {
    display: grid;
    align-content: start;
    gap: 4px;
  }

  .colHead {
    color: var(--lab-muted);
    text-align: center;
  }

  .rowHead {
    align-self: center;
    overflow: hidden;
    color: var(--lab-muted);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .cell {
    display: grid;
    place-items: center;
    height: 30px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.04);
    color: var(--scale, var(--lab-muted));
    font-variant-numeric: tabular-nums;
    transition:
      background 0.4s ease,
      box-shadow 0.3s ease;
  }

  .cell[data-done] {
    animation: pop 0.35s ease-out;
  }

  .cell[data-best] {
    box-shadow: 0 0 0 2px var(--scale);
  }

  .side {
    display: grid;
    align-content: start;
    gap: 12px;
  }

  /* The leader of the run: one row on a gold line, no box. */
  .leader {
    display: grid;
    gap: 6px;
    padding: 2px 0 2px 14px;
    border-left: 2px solid var(--lab-accent);

    span {
      color: var(--lab-muted);
    }

    strong {
      color: var(--lab-text);
    }
  }

  .leader .leaderLabel {
    color: var(--lab-accent);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .leaderRow {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
  }

  .leaderShare {
    display: grid;
    justify-items: end;
    max-width: 160px;
    text-align: right;
  }

  .gain {
    color: var(--lab-gain) !important;
    font-variant-numeric: tabular-nums;
  }

  .swapFrom {
    opacity: 0;
    transform: translateY(6px);
  }

  .swapActive {
    transition:
      opacity 0.25s ease,
      transform 0.25s ease;
  }

  .cards {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;

    @media (max-width: 1024px) {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .card {
    position: relative;
    display: grid;
    align-content: start;
    gap: 10px;
    padding: 20px 18px 18px;
    border: 1px solid var(--lab-line-soft);
    border-radius: 20px;
    background: rgba(255, 255, 255, 0.03);

    > strong {
      color: var(--lab-text);
    }

    > span:not(.rank, .chip) {
      color: var(--lab-muted);
    }
  }

  .cardName {
    color: var(--lab-text);
  }

  /* Every card leads somewhere: the instruction of the strategy and the game itself. */
  .cardActions {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr);
    gap: 8px;
    margin-top: 4px;

    &[data-single] {
      grid-template-columns: minmax(0, 1fr);
    }

    :global(.lab-btn) {
      width: 100%;
      padding: 0 14px;
    }
  }

  .card[data-first] {
    border-color: color-mix(in srgb, var(--lab-accent) 60%, transparent);
    background: linear-gradient(
      160deg,
      color-mix(in srgb, var(--lab-accent) 16%, transparent),
      color-mix(in srgb, var(--lab-accent) 4%, transparent)
    );
  }

  .rank {
    position: absolute;
    top: -10px;
    left: 16px;
    padding: 3px 10px;
    border-radius: 999px;
    background: var(--lab-raised);
    color: var(--lab-text);
  }

  .card[data-first] .rank {
    background: var(--lab-accent-fill);
    color: var(--lab-ink);
  }

  .chip {
    display: inline-flex;
    align-items: center;
    justify-self: start;
    gap: 6px;
    padding: 4px 12px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.06);
    color: var(--lab-muted);

    b {
      color: var(--lab-text);
    }
  }

  .share {
    display: grid;
    gap: 2px;

    strong {
      color: var(--lab-gain);
      font-variant-numeric: tabular-nums;
    }

    span {
      color: var(--lab-muted);
    }
  }

  .own {
    display: grid;
    grid-template-columns: 32px minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
    padding: 10px;
    border-radius: 14px;
    background: var(--lab-accent-soft);

    img {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      object-fit: cover;
    }

    span {
      color: var(--lab-text);
    }

    strong {
      color: var(--lab-gain);
      font-variant-numeric: tabular-nums;
    }
  }

  .foot {
    color: var(--lab-faint);
  }

  /* The target action over the whole width, the quiet one under it. */
  .actions {
    display: grid;
    gap: 12px;
  }

  .again {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    width: 100%;
    min-height: 48px;
    padding: 0 20px;
    border-radius: 14px;
    background: var(--lab-raised);
    color: var(--lab-text);
    cursor: pointer;
    transition: background 0.15s ease;

    &:hover {
      background: var(--lab-high);
    }

    @media (max-width: 600px) {
      width: 100%;
    }
  }

  @keyframes pulse {
    50% {
      opacity: 0.3;
    }
  }

  @keyframes pop {
    from {
      transform: scale(0.85);
    }

    to {
      transform: none;
    }
  }

  @keyframes slide {
    from {
      opacity: 0;
      transform: translateY(-6px);
    }

    to {
      opacity: 1;
      transform: none;
    }
  }
</style>
