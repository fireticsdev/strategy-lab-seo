<template>
  <section
    ref="rootRef"
    :class="$style.root"
    data-testid="game-picker"
  >
    <form
      v-if="phase === 'idle'"
      :class="$style.panel"
      @submit.prevent="start"
    >
      <LabTacticPick
        v-model="form.tactic"
        :fixed="Boolean(props.tactic)"
        :label="t('Your strategy')"
        testid="game-picker-tactic"
      />
      <LabRunBar
        :label="t('Find games for this strategy')"
        :hint="t('About 10 seconds')"
        testid="game-picker-run"
      >
        <LabSelectField
          v-model="form.budget"
          :label="t('Budget')"
          :value="money(form.budget)"
          testid="game-picker-budget-select"
        >
          <template #default="{ close }">
            <LabAmountField
              v-model="form.budget"
              bare
              :label="t('Budget')"
              :presets="LAB_BUDGETS"
              :min="LAB_BUDGET_LIMITS.min"
              :max="LAB_BUDGET_LIMITS.max"
              testid="game-picker-budget"
              @done="close"
            />
          </template>
        </LabSelectField>
        <LabSelectField
          v-model="form.goal"
          :label="t('Goal')"
          :options="goalOptions"
          testid="game-picker-goal"
        />
      </LabRunBar>
    </form>

    <div
      v-else
      :class="$style.panel"
      :aria-live="phase === 'search' ? 'polite' : undefined"
    >
      <header :class="$style.head">
        <div class="flex min-w-0 flex-col gap-1">
          <span
            class="text-title-2xs"
            :class="$style.eyebrow"
            :data-live="phase === 'search' || undefined"
          >
            <i aria-hidden="true"></i>
            {{ phase === 'search' ? t('Testing the strategy in every game') : t('Games for your strategy') }}
          </span>
          <h3 class="text-title-lg">
            {{ labels.strategy(form.tactic) }} · {{ money(form.budget) }} · {{ labLabels.goal(form.goal) }}
          </h3>
        </div>
        <button
          v-if="phase === 'search'"
          type="button"
          class="text-body-strong-xs"
          :class="$style.ghost"
          @click="search.skip()"
        >
          {{ t('Skip to the result') }}
        </button>
        <button
          v-else
          type="button"
          class="text-body-strong-xs"
          :class="$style.ghost"
          @click="phase = 'idle'"
        >
          <BrickIcon
            name="settings"
            class="size-4"
          />
          {{ t('Change') }}
        </button>
      </header>
      <template v-if="phase === 'search'">
        <div :class="$style.meter">
          <span :style="{ width: `${search.progress.value * 100}%` }"></span>
        </div>
        <span
          class="text-body-xs"
          :class="$style.counters"
        >
          {{
            t('%s of %s games tested · %s sessions played', [
              formatNumber(search.done.value),
              formatNumber(games.length),
              formatNumber(search.done.value * SESSIONS),
            ])
          }}
        </span>
      </template>
      <TransitionGroup
        tag="ol"
        :class="$style.list"
        :moveClass="$style.move"
      >
        <li
          v-for="(row, index) in shownRows"
          :key="row.game.alias"
          :class="$style.row"
          :data-first="(phase === 'done' && !props.onPick && index === 0) || undefined"
          :data-picked="(props.onPick && row.game.alias === props.picked) || undefined"
          :data-pending="row.share === undefined || undefined"
          :data-scale="
            row.share === undefined ? undefined : getScaleTone(row.share, shareRange.min, shareRange.max)
          "
        >
          <span
            class="text-title-sm"
            :class="$style.place"
          >
            {{ index + 1 }}
          </span>
          <img
            :src="getGameCover(row.game)"
            :alt="row.game.title"
            aria-hidden="true"
            width="56"
            height="56"
            :class="$style.cover"
          />
          <div class="flex min-w-0 flex-col gap-1">
            <button
              type="button"
              class="truncate text-left text-title-sm"
              :class="$style.title"
              :disabled="Boolean(props.onPick) && row.share === undefined"
              :data-testid="props.onPick ? `game-picker-pick-${row.game.alias}` : undefined"
              @click="choose(row)"
            >
              {{ row.game.title }}
            </button>
            <span class="truncate text-body-2xs">
              <template v-if="!props.hideProvider">
                {{ isFeatured(row.game) ? t('Recommended') : row.game.provider }} ·
              </template>
              {{ labLabels.target(row.play, getDefaultTarget(row.play)) }} · RTP
              {{ formatPercent(getGameRtp(row.game), 1) }}
            </span>
          </div>
          <div :class="$style.score">
            <strong class="text-title-lg">
              {{ row.share === undefined ? '…' : formatPercent(row.share, 1) }}
            </strong>
            <span class="text-body-2xs">{{ t('reach the goal') }}</span>
          </div>
          <span :class="$style.bar">
            <span :style="{ width: `${((row.share ?? 0) / maxShare) * 100}%` }"></span>
          </span>
        </li>
      </TransitionGroup>
      <div
        v-if="phase === 'done'"
        :class="$style.more"
      >
        <button
          v-if="rows.length > limit"
          type="button"
          class="text-body-strong-sm"
          :class="$style.ghost"
          @click="expanded = !expanded"
        >
          {{ expanded ? t('Show the top %s', [limit]) : t('Show all %s games', [rows.length]) }}
        </button>
        <NuxtLink
          v-if="!props.onPick"
          :to="localePath('/games')"
          class="text-body-strong-sm"
          :class="$style.link"
        >
          {{ t('View all games') }}
          <BrickIcon
            name="arrow-right"
            class="size-4"
          />
        </NuxtLink>
      </div>
      <div
        v-if="phase === 'done' && top && !props.onPick"
        :class="$style.cta"
      >
        <span class="text-body-sm">
          {{
            t('%s works best in %s: %s of sessions reach the goal.', [
              labels.strategy(form.tactic),
              top.game.title,
              formatPercent(top.share ?? 0, 1),
            ])
          }}
        </span>
        <LabSpinariumAction
          :path="getGamePath(top.game)"
          :target="`games_${form.tactic}`"
          :caption="t('Try %s in %s', [labels.strategy(form.tactic), top.game.title])"
        />
      </div>
      <p
        v-if="phase === 'done'"
        class="text-body-2xs"
        :class="$style.foot"
      >
        {{
          t('Simulation: %s sessions per game at its own RTP, the default bet of each game, seed %s.', [
            formatNumber(SESSIONS),
            LAB_SEED,
          ])
        }}
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
  // Games for a strategy: one betting system runs in every Spinarium Original and PoggiPlay game on the same
  // plan, each game at its own RTP and model (data/catalog.ts, workers/search.worker.ts), and the games are
  // ranked by the share of sessions that reached the goal. With onPick (the strategy steps) it starts on its
  // own, a tap on a row picks that game for the next step instead of opening the game sheet, and the best game
  // is picked when the run ends.
  import type { SearchItem } from '@/workers/search.worker'

  import {
    type CatalogGame,
    FEATURED_GAMES,
    getGameCover,
    getGamePath,
    getGameRtp,
    isFeatured,
    toPlayGame,
  } from '@/data/catalog'
  import {
    ALL_TACTICS,
    getDefaultTarget,
    getLabConfig,
    LAB_BUDGET_LIMITS,
    LAB_BUDGETS,
    LAB_GOALS,
    LAB_SEARCH_SESSIONS,
    LAB_SEED,
    type LabGame,
    type LabGoal,
  } from '@/data/lab'
  import { type StrategyId } from '@/data/site'
  import { getScaleRange, getScaleTone } from '@/utils/scale'
  import { toolOptions } from '@/utils/tool-options'

  interface Row {
    game: CatalogGame
    play: LabGame
    share?: number
  }

  // hideProvider: the home page names no provider in the result rows.
  const props = defineProps<{
    hideProvider?: boolean
    onPick?: (game: CatalogGame, share: number | undefined, plan: { budget: number; goal: LabGoal }) => void
    /** Alias of the picked game, marked in the list. */
    picked?: string
    tactic?: StrategyId
  }>()
  const SESSIONS = LAB_SEARCH_SESSIONS
  const SEARCH_MS = 9000
  const SHOWN = 8

  const { localePath, t } = useLocale()
  const labels = useLabels()
  const labLabels = useLabLabels()
  const { formatNumber, formatPercent } = useMarket()
  const { money } = useCurrency()
  const { track } = useAnalytics()
  const sheet = useGameSheet()
  const search = useSearch()
  const route = useRoute()
  const rootRef = ref<HTMLElement>()

  const form = reactive<{ budget: number; goal: LabGoal; tactic: StrategyId }>({
    budget: 100,
    goal: 'half',
    tactic: props.tactic ?? 'martingale',
  })
  const phase = ref<'done' | 'idle' | 'search'>('idle')
  const expanded = ref(false)
  const games = FEATURED_GAMES.map((game) => ({ game, play: toPlayGame(game) }))

  const goalOptions = computed(() => LAB_GOALS.map((value) => ({ label: labLabels.goal(value), value })))

  const items = computed((): SearchItem[] =>
    games.map(({ game, play }, index) => ({
      config: getLabConfig(
        play,
        {
          budget: form.budget,
          game: play.id,
          goal: form.goal,
          // Each game plays its own sessions.
          seed: LAB_SEED + index * 1000,
          sessions: SESSIONS,
          strategy: form.tactic,
          target: getDefaultTarget(play).id,
        },
        getGameRtp(game),
      ),
      id: game.alias,
    })),
  )

  const rows = computed((): Row[] =>
    games
      .map(({ game, play }) => ({
        game,
        play,
        share: search.results.value.find((item) => item.id === game.alias)?.goalShare,
      }))
      .toSorted((left, right) => (right.share ?? -1) - (left.share ?? -1)),
  )
  // The strategy steps keep the list to the top three: the picked game and two to choose instead.
  const limit = computed(() => (props.onPick ? 3 : SHOWN))
  const shownRows = computed(() => (expanded.value ? rows.value : rows.value.slice(0, limit.value)))
  const maxShare = computed(() => Math.max(0.01, ...rows.value.map((row) => row.share ?? 0)))
  const shareRange = computed(() =>
    getScaleRange(rows.value.flatMap((row) => (row.share === undefined ? [] : [row.share]))),
  )
  const top = computed(() => (rows.value[0]?.share === undefined ? undefined : rows.value[0]))

  function choose(row: Row): void {
    if (props.onPick) {
      props.onPick(row.game, row.share, { budget: form.budget, goal: form.goal })
      return
    }
    sheet.open(row.game)
  }

  async function start(): Promise<void> {
    track({ event: 'game_pick', strategy: form.tactic })
    if (!props.onPick) {
      rootRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    expanded.value = false
    phase.value = 'search'
    await search.run(items.value, SEARCH_MS)
    phase.value = 'done'
    if (props.onPick && top.value) {
      props.onPick(top.value.game, top.value.share, { budget: form.budget, goal: form.goal })
    }
  }

  watch(
    () => props.tactic,
    (value) => {
      if (value) {
        form.tactic = value
      }
    },
  )

  /** `?tactic=<id>` (links from the strategy guide) preselects the strategy when the page does not fix one. */
  function applyQuery(): void {
    const options = toolOptions(route)
    const wanted = options.get('tactic')
    const tactic = ALL_TACTICS.find((item) => item === wanted)
    if (!props.tactic && tactic) {
      form.tactic = tactic
      phase.value = 'idle'
    }
  }

  onMounted(async () => {
    applyQuery()
    if (props.onPick) {
      await start()
    }
  })
  watch(() => route.fullPath, applyQuery)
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

  /* The rule of the chosen strategy in one line, with the way to its full essence. */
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
    }
  }

  .eyebrow[data-live] i {
    background: var(--lab-accent);
    animation: pulse 1.2s ease-in-out infinite;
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
    color: var(--lab-muted);
    font-variant-numeric: tabular-nums;
  }

  .list {
    display: grid;
    gap: 8px;
  }

  .move {
    transition: transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1);
  }

  .row {
    position: relative;
    display: grid;
    grid-template-columns: 28px 56px minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    overflow: hidden;
    padding: 12px 16px 16px;
    border: 1px solid var(--lab-line-soft);
    border-radius: 18px;
    background: rgba(255, 255, 255, 0.03);
    transition: opacity 0.3s ease;

    @media (max-width: 600px) {
      grid-template-columns: 22px 44px minmax(0, 1fr);
    }
  }

  .row[data-pending] {
    opacity: 0.55;
  }

  .row[data-first],
  .row[data-picked] {
    border-color: color-mix(in srgb, var(--lab-accent) 45%, transparent);
    background: color-mix(in srgb, var(--lab-accent) 12%, transparent);
  }

  /* Picking a game for the next step: the whole row is the button. */
  .row .title[data-testid]::after {
    position: absolute;
    inset: 0;
    content: '';
  }

  .place {
    color: var(--lab-faint);
    text-align: center;
  }

  .cover {
    width: 56px;
    height: 56px;
    border-radius: 14px;
    object-fit: cover;

    @media (max-width: 600px) {
      width: 44px;
      height: 44px;
    }
  }

  .title {
    max-width: 100%;
    color: var(--lab-text);
    cursor: pointer;

    &:hover {
      color: var(--lab-accent);
    }
  }

  .more {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--lab-accent);
  }

  .score {
    display: grid;
    justify-items: end;
    gap: 2px;

    strong {
      color: var(--scale, var(--lab-text));
      font-variant-numeric: tabular-nums;
    }

    span {
      color: var(--lab-muted);
    }

    @media (max-width: 600px) {
      grid-column: 3;
      justify-items: start;
    }
  }

  .bar {
    position: absolute;
    right: 16px;
    bottom: 8px;
    left: 16px;
    height: 3px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.05);

    span {
      display: block;
      height: 100%;
      border-radius: inherit;
      background: var(--scale, var(--lab-faint));
      transition:
        width 0.5s ease,
        background 0.3s ease;
    }
  }

  .cta {
    display: grid;
    gap: 12px;
    padding: 16px;
    border-radius: 18px;
    background: var(--lab-accent-soft);

    > span {
      color: var(--lab-text);
    }
  }

  .foot {
    color: var(--lab-faint);
  }

  @keyframes pulse {
    50% {
      opacity: 0.3;
    }
  }
</style>
