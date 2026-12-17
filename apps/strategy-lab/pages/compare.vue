<template>
  <div class="lab-page">
    <LabPageHead
      :title="content.h1"
      :lead="content.lead"
      :lang="content.lang"
      :eyebrow="t('Comparison')"
      :breadcrumbs="breadcrumbs"
    />

    <LabSection testid="compare-tool">
      <div
        v-if="!mounted"
        :class="$style.skeleton"
      ></div>

      <div
        v-else-if="!games.length"
        class="lab-card"
        :class="$style.empty"
        data-testid="compare-empty"
      >
        <div :class="$style.emptyText">
          <span :class="$style.emptyIcon">
            <BrickIcon
              name="scale"
              class="size-7"
            />
          </span>
          <h2 class="text-headline-sm">{{ t('Your comparison is empty') }}</h2>
          <p class="text-body-md">
            {{
              t('Add games with the scale button on any game card or from the game sheet, then come back here.')
            }}
          </p>
          <div :class="$style.emptyActions">
            <button
              type="button"
              class="lab-btn"
              data-testid="compare-fill"
              @click="fillTop"
            >
              <BrickIcon
                name="hot"
                class="size-5"
              />
              {{ t('Compare the top %s games', [starters.length]) }}
            </button>
            <NuxtLink
              :to="localePath('/games')"
              class="lab-btn lab-btn--ghost"
            >
              <BrickIcon
                name="grid"
                class="size-5"
              />
              {{ t('Browse all games') }}
            </NuxtLink>
          </div>
        </div>
        <!-- What the comparison will show: the most-played games with their catalogue RTP. -->
        <div
          :class="$style.preview"
          aria-hidden="true"
        >
          <div
            v-for="game in starters"
            :key="game.alias"
            :class="$style.previewCol"
          >
            <img
              :src="getGameCover(game)"
              :alt="game.title"
              width="64"
              height="64"
              loading="lazy"
            />
            <strong class="truncate text-title-xs">{{ game.title }}</strong>
            <span class="text-body-2xs">RTP</span>
            <b class="text-title-md">{{ formatPercent(getGameRtp(game), 1) }}</b>
            <span class="text-body-2xs">{{ t('Best strategy (AI)') }}</span>
            <i></i>
            <i></i>
          </div>
        </div>
      </div>

      <div
        v-else
        :class="$style.board"
        :style="{ '--cols': columns.length }"
      >
        <div :class="$style.toolbar">
          <div :class="$style.count">
            <strong class="text-title-md">{{ t('%s of %s games', [games.length, MAX_COMPARE]) }}</strong>
            <span class="text-body-xs">{{ t('The best value of each row is marked gold.') }}</span>
          </div>
          <div :class="$style.bet">
            <LabNumberField
              v-model="betLocal"
              :label="t('Your bet')"
              :prefix="symbol"
              :min="toLocal(0.1)"
              :step="niceStep(0.5)"
              testid="compare-bet"
            />
          </div>
          <LabSwitch
            v-model="onlyDifferences"
            :label="t('Only differences')"
            testid="compare-differences"
          />
          <div :class="$style.tools">
            <NuxtLink
              :to="localePath('/games')"
              class="lab-btn lab-btn--ghost lab-btn--sm"
            >
              <BrickIcon
                name="plus"
                class="size-4"
              />
              {{ t('Add games') }}
            </NuxtLink>
            <button
              type="button"
              class="lab-btn lab-btn--ghost lab-btn--sm"
              data-testid="compare-clear"
              @click="compare.clear()"
            >
              <BrickIcon
                name="clear"
                class="size-4"
              />
              {{ t('Clear all') }}
            </button>
          </div>
        </div>

        <!-- While the AI plays: one progress line, no half-filled cells. Then the verdict. -->
        <div
          v-if="!isReady"
          class="lab-card"
          :class="$style.progress"
          aria-live="polite"
          data-testid="compare-progress"
        >
          <span :class="$style.progressIcon">
            <BrickIcon
              name="cpu"
              class="size-5"
            />
          </span>
          <div class="flex min-w-0 flex-col gap-1">
            <strong class="text-title-sm">
              {{ t('AI is testing %s strategies in %s games', [formatNumber(search.total.value), games.length]) }}
            </strong>
            <span class="text-body-xs">{{ t('The AI rows appear when every game is checked.') }}</span>
          </div>
          <b class="text-title-md">{{ formatPercent(search.progress.value, 0) }}</b>
          <i :class="$style.progressBar">
            <i :style="{ width: `${search.progress.value * 100}%` }"></i>
          </i>
        </div>
        <div
          v-else-if="winner"
          class="lab-card"
          :class="$style.verdict"
          data-testid="compare-verdict"
        >
          <img
            :src="getGameCover(winner.game)"
            :alt="winner.game.title"
            aria-hidden="true"
            width="64"
            height="64"
          />
          <div class="flex min-w-0 flex-col gap-1">
            <span
              class="text-title-2xs"
              :class="$style.verdictEyebrow"
            >
              <BrickIcon
                name="trophy2"
                class="size-4"
              />
              {{ t('Best choice for +50%') }}
            </span>
            <strong class="text-title-lg">{{ winner.game.title }}</strong>
            <span class="text-body-sm">
              {{
                t('%s with %s: %s of sessions reach +50% · RTP %s', [
                  labels.strategy(winner.best.tactic),
                  labLabels.target(winner.play, getLabTarget(winner.play, winner.best.target)),
                  formatPercent(winner.best.share, 1),
                  formatPercent(winner.rtp, 1),
                ])
              }}
            </span>
          </div>
          <div :class="$style.verdictActions">
            <NuxtLink
              :to="localePath(`/picker#game=${winner.game.alias}&run=1`)"
              class="lab-btn lab-btn--wide"
            >
              <BrickIcon
                name="sparkles"
                class="size-5"
              />
              {{ t('AI strategy for %s', [winner.game.title]) }}
            </NuxtLink>
            <LabTacticInfo :tactic="winner.best.tactic">{{ t('How it works') }}</LabTacticInfo>
          </div>
          <LabTacticMoves
            :tactic="winner.best.tactic"
            :title="t('%s: how to play it', [labels.strategy(winner.best.tactic)])"
            :class="$style.verdictMoves"
            testid="compare-verdict-moves"
          />
        </div>

        <div :class="$style.scroll">
          <div
            :class="$style.grid"
            role="table"
            data-testid="compare-table"
          >
            <div
              :class="$style.headRow"
              role="row"
            >
              <span
                :class="$style.corner"
                role="columnheader"
              >
                <span class="sr-only">{{ t('Game') }}</span>
              </span>
              <div
                v-for="column in columns"
                :key="column.game.alias"
                :class="$style.game"
                :data-winner="winner?.game.alias === column.game.alias || undefined"
                role="columnheader"
              >
                <button
                  type="button"
                  :class="$style.cover"
                  :aria-label="column.game.title"
                  @click="sheet.open(column.game)"
                >
                  <LabGameArt
                    v-if="column.game.original"
                    :slug="column.game.alias"
                  />
                  <LabGameCover
                    v-else
                    :id="column.game.id"
                    :title="column.game.title"
                    :image="getGameCover(column.game)"
                    :category="column.game.category"
                  />
                </button>
                <button
                  type="button"
                  :class="$style.remove"
                  :aria-label="t('Remove %s', [column.game.title])"
                  @click="compare.remove(column.game.alias)"
                >
                  <BrickIcon
                    name="close"
                    class="size-4"
                  />
                </button>
                <strong class="truncate text-title-sm">{{ column.game.title }}</strong>
                <span class="truncate text-body-2xs">
                  {{ isFeatured(column.game) ? t('Recommended') : column.game.provider }}
                </span>
              </div>
            </div>

            <template
              v-for="group in groups"
              :key="group.id"
            >
              <div
                :class="$style.groupRow"
                role="row"
              >
                <span
                  class="text-title-2xs"
                  role="rowheader"
                >
                  {{ group.title }}
                </span>
              </div>
              <div
                v-for="row in group.rows"
                :key="row.key"
                :class="$style.row"
                role="row"
              >
                <span
                  class="text-body-strong-xs"
                  :class="$style.label"
                  role="rowheader"
                >
                  {{ row.label }}
                </span>
                <div
                  v-for="(cell, index) in row.cells"
                  :key="columns[index]?.game.alias"
                  :class="$style.cell"
                  :data-best="row.best.includes(index) || undefined"
                  role="cell"
                >
                  <span :class="$style.value">
                    <span :class="[$style.num, textClass(row, cell)]">
                      {{ cell.text }}
                    </span>
                    <BrickIcon
                      v-if="row.best.includes(index)"
                      name="trophy2"
                      class="size-4"
                      :class="$style.crown"
                    />
                    <LabTacticInfo
                      v-if="cell.tactic"
                      :tactic="cell.tactic"
                      :class="$style.info"
                    />
                  </span>
                  <span
                    v-if="cell.sub"
                    class="text-body-xs"
                    :class="$style.sub"
                  >
                    {{ cell.sub }}
                  </span>
                  <i
                    v-if="cell.bar !== undefined"
                    :class="$style.bar"
                    :data-scale="cell.tone"
                  >
                    <i :style="{ width: `${Math.max(4, cell.bar * 100)}%` }"></i>
                  </i>
                </div>
              </div>
            </template>

            <div
              :class="[$style.row, $style.actionsRow]"
              role="row"
            >
              <span
                class="text-body-strong-xs"
                :class="$style.label"
                role="rowheader"
              >
                {{ t('Next step') }}
              </span>
              <div
                v-for="column in columns"
                :key="column.game.alias"
                :class="$style.cell"
                role="cell"
              >
                <button
                  v-if="canLinkGames"
                  type="button"
                  class="lab-btn lab-btn--sm"
                  @click="playGame(column.game)"
                >
                  <BrickIcon
                    name="play-fill"
                    class="size-4"
                  />
                  {{ t('Play') }}
                </button>
                <NuxtLink
                  :to="localePath(`/picker#game=${column.game.alias}&run=1`)"
                  class="lab-btn lab-btn--ghost lab-btn--sm"
                >
                  <BrickIcon
                    name="sparkles"
                    class="size-4"
                  />
                  {{ t('AI strategy') }}
                </NuxtLink>
              </div>
            </div>
          </div>
        </div>
        <!-- A phone has no room for columns: every metric is a card with the games one under another. -->
        <div
          :class="$style.list"
          data-testid="compare-list"
        >
          <ul :class="$style.strip">
            <li
              v-for="column in columns"
              :key="column.game.alias"
              :data-winner="winner?.game.alias === column.game.alias || undefined"
            >
              <button
                type="button"
                :class="$style.stripCover"
                :aria-label="column.game.title"
                @click="sheet.open(column.game)"
              >
                <img
                  :src="getGameCover(column.game)"
                  :alt="column.game.title"
                  width="48"
                  height="48"
                />
              </button>
              <span class="truncate text-body-strong-2xs">{{ column.game.title }}</span>
              <button
                type="button"
                :class="$style.stripRemove"
                :aria-label="t('Remove %s', [column.game.title])"
                @click="compare.remove(column.game.alias)"
              >
                <BrickIcon
                  name="close"
                  class="size-3"
                />
              </button>
            </li>
          </ul>
          <template
            v-for="group in groups"
            :key="group.id"
          >
            <span
              class="text-title-2xs"
              :class="$style.listGroup"
            >
              {{ group.title }}
            </span>
            <section
              v-for="row in group.rows"
              :key="row.key"
              class="lab-card"
              :class="$style.metric"
            >
              <h3 class="text-body-strong-xs">{{ row.label }}</h3>
              <ul>
                <li
                  v-for="(cell, index) in row.cells"
                  :key="columns[index]?.game.alias"
                  :data-best="row.best.includes(index) || undefined"
                  :data-inline="row.strong || cell.bar !== undefined || undefined"
                >
                  <img
                    v-if="columns[index]"
                    :src="getGameCover(columns[index].game)"
                    :alt="columns[index].game.title"
                    aria-hidden="true"
                    width="32"
                    height="32"
                  />
                  <span :class="$style.metricMain">
                    <span
                      class="truncate text-body-xs"
                      :class="$style.metricName"
                    >
                      {{ columns[index]?.game.title }}
                    </span>
                    <span :class="$style.value">
                      <span :class="[$style.num, textClass(row, cell)]">
                        {{ cell.text }}
                      </span>
                      <span
                        v-if="cell.sub"
                        class="shrink-0 text-body-xs"
                        :class="$style.sub"
                      >
                        {{ cell.sub }}
                      </span>
                      <BrickIcon
                        v-if="row.best.includes(index)"
                        name="trophy2"
                        class="size-4"
                        :class="$style.crown"
                      />
                    </span>
                    <i
                      v-if="cell.bar !== undefined"
                      :class="$style.bar"
                      :data-scale="cell.tone"
                    >
                      <i :style="{ width: `${Math.max(4, cell.bar * 100)}%` }"></i>
                    </i>
                  </span>
                  <LabTacticInfo
                    v-if="cell.tactic"
                    :tactic="cell.tactic"
                  />
                </li>
              </ul>
            </section>
          </template>
        </div>
        <p
          class="text-body-2xs"
          :class="$style.faint"
        >
          {{
            t(
              'RTP from the game catalogue. AI rows: %s sessions per strategy and bet, budget %s, goal +50%, seed %s.',
              [formatNumber(SESSIONS), money(100), LAB_SEED],
            )
          }}
        </p>
      </div>
    </LabSection>

    <LabSection
      band
      :title="t('Add more games')"
      :lead="t('Recommended games and lab picks: tap the scale button to add a game.')"
      :linkPath="localePath('/games')"
      :linkLabel="t('View all games')"
      testid="compare-suggestions"
    >
      <LabGameRail
        :games="suggestions"
        testid="compare-suggestions-rail"
      />
    </LabSection>

    <LabMoreTools
      exclude="compare"
      testid="compare-tools"
    />
    <LabPageArticle :content="content" />
  </div>
</template>

<script setup lang="ts">
  // The comparison list side by side, like a shop comparison: catalogue facts, the cost of 100 bets at the
  // visitor's bet, and the best strategy the AI finds in each game (workers/search.worker.ts).
  import type { StrategyId } from '@/data/site'
  import type { SearchItem } from '@/workers/search.worker'

  import { MAX_COMPARE } from '@/composables/compare'
  import {
    type CatalogGame,
    FEATURED_GAMES,
    getGameCover,
    getGamePath,
    getGameRtp,
    isFeatured,
    toPlayGame,
  } from '@/data/catalog'
  import { ALL_TACTICS, getLabConfig, getLabTarget, LAB_SEARCH_SESSIONS, LAB_SEED, type LabGame } from '@/data/lab'
  import { getPopular } from '@/data/popular'
  import { getScaleRange, getScaleTone, type ScaleTone } from '@/utils/scale'

  interface Cell {
    /** Length of the bar, 0..1 of the row's largest value. */
    bar?: number
    /** A second, quieter line: the bet of the strategy. */
    sub?: string
    tactic?: StrategyId
    text: string
    tone?: ScaleTone
  }

  interface Column {
    best?: { bustShare: number; share: number; tactic: StrategyId; target: string }
    game: CatalogGame
    play: LabGame
    rtp: number
  }

  interface Row {
    best: number[]
    cells: Cell[]
    group: 'ai' | 'game' | 'money'
    key: string
    label: string
    strong?: boolean
  }

  const SESSIONS = LAB_SEARCH_SESSIONS
  const SEARCH_MS = 2500

  const { localePath, t } = useLocale()
  const labels = useLabels()
  const labLabels = useLabLabels()
  const { canLinkGames, formatNumber, formatPercent } = useMarket()
  const { money, niceStep, symbol, toLocal, toUsd } = useCurrency()
  const compare = useCompare()
  const sheet = useGameSheet()
  const spinarium = useSpinarium()
  const search = useSearch()
  const content = await usePageContent('compare')
  const breadcrumbs = [
    { name: t('Home'), path: localePath('/') },
    { name: t('Comparison'), path: localePath('/compare') },
  ]

  const mounted = ref(false)
  const onlyDifferences = ref(false)
  /** Bet for the cost row, in the visitor's currency. */
  const betLocal = ref(toLocal(1))

  const games = computed(() => compare.games.value)
  const suggestions = computed(() => FEATURED_GAMES.filter((game) => !compare.has(game)))
  /** The most-played games: one tap fills an empty comparison with them. */
  const starters = getPopular(3)

  function fillTop(): void {
    for (const game of starters) {
      if (!compare.has(game)) {
        compare.toggle(game)
      }
    }
  }

  const columns = computed((): Column[] =>
    games.value.map((game) => {
      const prefix = `${game.alias}|`
      const best = search.results.value
        .filter((result) => result.id.startsWith(prefix))
        .toSorted((left, right) => right.goalShare - left.goalShare)[0]
      const [, tactic, target] = (best?.id.split('|') ?? []) as [string, StrategyId, string]
      return {
        best: best ? { bustShare: best.bustShare, share: best.goalShare, tactic, target } : undefined,
        game,
        play: toPlayGame(game),
        rtp: getGameRtp(game),
      }
    }),
  )

  /** Indexes of the best value; none when there is no real leader (more than half of the games share it). */
  function bestOf(values: (number | undefined)[], higher: boolean): number[] {
    const known = values.filter((value): value is number => value !== undefined)
    if (known.length < 2) {
      return []
    }
    const top = higher ? Math.max(...known) : Math.min(...known)
    const winners = values.flatMap((value, index) => (value === top ? [index] : []))
    return winners.length * 2 > known.length ? [] : winners
  }

  /** How the lab plays a game, in a few words: the RTP has its own row. */
  function modelLabel(column: Column): string {
    switch (column.play.model) {
      case 'odds':
        return t('Fixed-odds bet')
      case 'slot':
        return t('Slot model')
      default:
        return t('%s model', [column.play.mechanic ?? column.play.title])
    }
  }

  /** Numbers of the key rows large, a strategy name bold, plain facts regular. */
  function textClass(row: Row, cell: Cell): string {
    if (row.strong) {
      return 'text-title-sm'
    }
    // A strategy name stays on one line next to its info button; plain facts wrap.
    return cell.tactic ? 'text-body-strong-sm truncate' : 'text-body-sm'
  }

  function volatilityLabel(column: Column): string {
    if (column.play.model !== 'slot') {
      return '—'
    }
    return { high: t('High'), low: t('Low'), medium: t('Medium') }[column.play.volatility ?? 'medium']
  }

  /** The AI rows wait for the whole search: a half-done search would rank the games on partial numbers. */
  const isReady = computed(() => search.status.value === 'done')

  /** Number cells: the bar is the share of the row's largest value, the colour its place in the row's range. */
  function numberCells(values: number[], text: (value: number) => string, higher: boolean): Cell[] {
    const range = getScaleRange(values.map((value) => (higher ? value : -value)))
    const top = Math.max(...values, 0)
    return values.map((value) => ({
      bar: top > 0 ? value / top : 0,
      text: text(value),
      tone: getScaleTone(higher ? value : -value, range.min, range.max),
    }))
  }

  const rows = computed((): Row[] => {
    const list = columns.value
    const bet = toUsd(betLocal.value)
    const ai: Row[] = isReady.value
      ? [
          {
            best: bestOf(
              list.map((column) => column.best?.share),
              true,
            ),
            cells: list.map((column) =>
              column.best
                ? {
                    sub: t('bet %s', [
                      labLabels.target(column.play, getLabTarget(column.play, column.best.target)),
                    ]),
                    tactic: column.best.tactic,
                    text: labels.strategy(column.best.tactic),
                  }
                : { text: '—' },
            ),
            group: 'ai',
            key: 'strategy',
            label: t('Best strategy (AI)'),
          },
          {
            best: bestOf(
              list.map((column) => column.best?.share),
              true,
            ),
            cells: numberCells(
              list.map((column) => column.best?.share ?? 0),
              (value) => formatPercent(value, 1),
              true,
            ),
            group: 'ai',
            key: 'share',
            label: t('Sessions that reach +50% with it'),
            strong: true,
          },
          {
            best: bestOf(
              list.map((column) => column.best?.bustShare),
              false,
            ),
            cells: numberCells(
              list.map((column) => column.best?.bustShare ?? 0),
              (value) => formatPercent(value, 1),
              false,
            ),
            group: 'ai',
            key: 'bust',
            label: t('Sessions that lose the budget'),
          },
        ]
      : []
    return [
      {
        best: bestOf(
          list.map((column) => column.rtp),
          true,
        ),
        // No bar: 96 % against 99 % would look almost the same; the gold mark shows the best RTP.
        cells: list.map((column) => ({ text: formatPercent(column.rtp, 2) })),
        group: 'money',
        key: 'rtp',
        label: 'RTP',
        strong: true,
      },
      {
        best: bestOf(
          list.map((column) => 1 - column.rtp),
          false,
        ),
        cells: numberCells(
          list.map((column) => 100 * bet * (1 - column.rtp)),
          (value) => money(value),
          false,
        ),
        group: 'money',
        key: 'cost',
        label: t('100 bets of %s cost on average', [money(bet)]),
        strong: true,
      },
      ...ai,
      {
        best: [],
        cells: list.map((column) => ({ text: modelLabel(column) })),
        group: 'game',
        key: 'model',
        label: t('How the lab plays it'),
      },
      {
        best: [],
        cells: list.map((column) => ({ text: volatilityLabel(column) })),
        group: 'game',
        key: 'volatility',
        label: t('Volatility'),
      },
      {
        best: [],
        cells: list.map((column) => ({ text: column.game.demo ? t('Yes') : t('No') })),
        group: 'game',
        key: 'demo',
        label: t('Demo'),
      },
    ]
  })

  const groups = computed(() => {
    // A row with no value in any game (volatility of non-slots) never shows.
    const filled = rows.value.filter((row) => row.cells.some((cell) => cell.text !== '—'))
    const shown = onlyDifferences.value
      ? filled.filter((row) => new Set(row.cells.map((cell) => cell.text)).size > 1)
      : filled
    const titles: Record<Row['group'], string> = {
      ai: t('AI strategy'),
      game: t('About the game'),
      money: t('Return and cost'),
    }
    return (['money', 'ai', 'game'] as const)
      .map((id) => ({ id, rows: shown.filter((row) => row.group === id), title: titles[id] }))
      .filter((group) => group.rows.length)
  })

  /** The game with the largest share of sessions that reach +50%, once the AI has checked every game. */
  const winner = computed(() => {
    if (!isReady.value || columns.value.length < 2) {
      return undefined
    }
    const ranked = columns.value
      .flatMap((column) => (column.best ? [{ ...column, best: column.best }] : []))
      .toSorted((left, right) => right.best.share - left.best.share || right.rtp - left.rtp)
    return ranked[0]
  })

  function items(): SearchItem[] {
    return games.value.flatMap((game) => {
      const play = toPlayGame(game)
      return ALL_TACTICS.flatMap((tactic) =>
        play.targets.map((target) => ({
          config: getLabConfig(
            play,
            {
              budget: 100,
              game: play.id,
              goal: 'half',
              seed: LAB_SEED,
              sessions: SESSIONS,
              strategy: tactic,
              target: target.id,
            },
            getGameRtp(game),
          ),
          id: `${game.alias}|${tactic}|${target.id}`,
        })),
      )
    })
  }

  function playGame(game: CatalogGame): void {
    spinarium.open(getGamePath(game), {
      pageId: 'compare',
      target: game.original ? game.alias : 'catalog_game',
    })
  }

  async function runAi(): Promise<void> {
    if (games.value.length) {
      await search.run(items(), SEARCH_MS)
    }
  }

  watch(
    () => games.value.map((game) => game.alias).join(','),
    async () => {
      if (mounted.value) {
        await runAi()
      }
    },
  )

  onMounted(async () => {
    mounted.value = true
    await runAi()
  })

  useSeo({ breadcrumbs, content, id: 'compare' })
</script>

<style module>
  .skeleton {
    height: 420px;
    border-radius: 24px;
    background: linear-gradient(90deg, var(--lab-raised), rgba(255, 255, 255, 0.06), var(--lab-raised)) 0 0 / 200%
      100%;
    animation: shimmer 1.4s linear infinite;
  }

  @keyframes shimmer {
    to {
      background-position: -200% 0;
    }
  }

  /* Empty: what to do on the left, what the comparison will look like on the right. */
  .empty {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    align-items: center;
    gap: 32px;
    padding: 36px;

    @media (max-width: 1024px) {
      grid-template-columns: minmax(0, 1fr);
      gap: 24px;
      padding: 24px;
    }

    @media (max-width: 600px) {
      padding: 20px 16px;
    }
  }

  .emptyText {
    display: grid;
    justify-items: start;
    gap: 12px;

    h2 {
      color: var(--lab-text);
    }

    p {
      max-width: 46ch;
      color: var(--lab-muted);
    }
  }

  .emptyIcon {
    display: grid;
    place-items: center;
    width: 56px;
    height: 56px;
    border-radius: 18px;
    background: var(--lab-accent-soft);
    color: var(--lab-accent);
  }

  .emptyActions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 8px;

    @media (max-width: 600px) {
      display: grid;
      width: 100%;
    }
  }

  .preview {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
  }

  .previewCol {
    display: grid;
    justify-items: start;
    gap: 6px;
    min-width: 0;
    padding: 16px;
    border-radius: var(--lab-radius);
    background: var(--lab-raised);

    img {
      width: 64px;
      height: 64px;
      margin-bottom: 4px;
      border-radius: 16px;
      object-fit: cover;
    }

    strong {
      max-width: 100%;
      color: var(--lab-text);
    }

    span {
      margin-top: 6px;
      color: var(--lab-faint);
    }

    b {
      color: var(--lab-text);
      font-variant-numeric: tabular-nums;
    }

    i {
      width: 100%;
      height: 10px;
      border-radius: 5px;
      background: var(--lab-high);
    }

    i + i {
      width: 60%;
    }

    @media (max-width: 600px) {
      padding: 12px 10px;

      img {
        width: 48px;
        height: 48px;
        border-radius: 12px;
      }
    }
  }

  .board {
    display: grid;
    gap: 16px;
  }

  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 12px 20px;
  }

  .count {
    display: grid;
    flex: 1;
    gap: 2px;
    min-width: 200px;

    strong {
      color: var(--lab-text);
    }

    span {
      color: var(--lab-muted);
    }
  }

  .bet {
    width: 200px;

    @media (max-width: 600px) {
      width: 100%;
    }
  }

  .tools {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  /* The AI at work: one line with a gold progress bar under it. */
  .progress {
    position: relative;
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) auto;
    align-items: center;
    gap: 14px;
    overflow: hidden;
    padding: 18px 20px 22px;
    border-radius: var(--lab-radius);

    strong {
      color: var(--lab-text);
    }

    span {
      color: var(--lab-muted);
    }

    b {
      color: var(--lab-accent);
      font-variant-numeric: tabular-nums;
    }
  }

  .progressIcon {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 14px;
    background: var(--lab-accent-soft);
    color: var(--lab-accent) !important;
    animation: think 1.4s ease-in-out infinite;
  }

  .progressBar {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    height: 4px;
    background: var(--lab-raised);

    i {
      display: block;
      height: 100%;
      background: var(--lab-accent-fill);
      transition: width 0.3s linear;
    }
  }

  @keyframes think {
    50% {
      opacity: 0.55;
    }
  }

  /* The verdict: the winner first, with the way to its strategy. */
  .verdict {
    display: grid;
    grid-template-columns: 64px minmax(0, 1fr) minmax(220px, 300px);
    align-items: center;
    gap: 18px;
    padding: 18px 20px;
    border-radius: var(--lab-radius);
    box-shadow:
      inset 0 0 0 1px var(--lab-accent-line),
      var(--lab-lift);

    img {
      width: 64px;
      height: 64px;
      border-radius: 16px;
      object-fit: cover;
    }

    strong {
      color: var(--lab-text);
    }

    > div > span:last-child {
      color: var(--lab-muted);
    }

    @media (max-width: 860px) {
      grid-template-columns: 56px minmax(0, 1fr);

      img {
        width: 56px;
        height: 56px;
      }
    }
  }

  .verdictEyebrow {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--lab-accent);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .verdictActions {
    display: grid;
    justify-items: center;
    gap: 8px;

    @media (max-width: 860px) {
      grid-column: 1 / -1;
    }
  }

  .verdictMoves {
    grid-column: 1 / -1;
  }

  .faint {
    color: var(--lab-faint);
  }

  /* The table: a card with a column per game. Rows share the columns through subgrid. */
  .scroll {
    overflow-x: auto;
    border-radius: var(--lab-radius-lg);
    background: var(--lab-surface);
    box-shadow: var(--lab-lift);
    overscroll-behavior-x: contain;

    @media (max-width: 600px) {
      display: none;
    }
  }

  /* Phone: the games as a strip on top, then a card per metric with the games one under another. */
  .list {
    display: none;

    @media (max-width: 600px) {
      display: grid;
      gap: 10px;
    }
  }

  .strip {
    display: flex;
    gap: 10px;
    margin-inline: calc(var(--lab-gutter) * -1);
    padding: 6px var(--lab-gutter) 4px;
    overflow-x: auto;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }

    li {
      position: relative;
      display: grid;
      flex: none;
      justify-items: center;
      gap: 4px;
      width: 64px;
      color: var(--lab-muted);
    }

    span {
      max-width: 100%;
    }
  }

  .stripCover {
    display: block;
    overflow: hidden;
    width: 52px;
    height: 52px;
    border-radius: 14px;
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  .strip li[data-winner] .stripCover {
    box-shadow:
      0 0 0 2px var(--lab-accent),
      0 8px 18px -8px rgba(255, 180, 31, 0.6);
  }

  .stripRemove {
    position: absolute;
    top: -4px;
    right: -2px;
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border-radius: 999px;
    background: var(--lab-surface-2);
    color: var(--lab-muted);
    box-shadow: 0 0 0 2px var(--lab-base);
  }

  .listGroup {
    margin-top: 10px;
    color: var(--lab-accent);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .metric {
    display: grid;
    gap: 6px;
    padding: 14px 14px 6px;

    h3 {
      color: var(--lab-muted);
    }

    li {
      display: grid;
      grid-template-columns: 32px minmax(0, 1fr) auto;
      align-items: center;
      gap: 12px;
      padding-block: 9px;
    }

    li + li {
      border-top: 1px solid var(--lab-line-soft);
    }

    img {
      width: 32px;
      height: 32px;
      border-radius: 9px;
      object-fit: cover;
    }
  }

  /* Numbers: the game and its value on one line, the bar under them. Text (a strategy, the model): the game on
     top, the value under it. */
  .metricMain {
    display: grid;
    grid-template-areas:
      'name'
      'value'
      'bar';
    gap: 3px;
    min-width: 0;

    .value {
      grid-area: value;
    }

    .bar {
      grid-area: bar;
    }
  }

  .metric li[data-inline] .metricMain {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      'name value'
      'bar bar';
    align-items: center;
    gap: 6px 12px;
  }

  .metricName {
    grid-area: name;
    color: var(--lab-muted);
  }

  .grid {
    display: grid;
    grid-template-columns: 220px repeat(var(--cols, 3), minmax(150px, 1fr));
    min-width: calc(220px + var(--cols, 3) * 150px);
  }

  .headRow,
  .row,
  .groupRow {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
  }

  .corner,
  .label {
    position: sticky;
    left: 0;
    z-index: 1;
    background: var(--lab-surface);
  }

  /* A game column head: a small cover, the title and the byline; the remove button sits in the corner. */
  .game {
    position: relative;
    display: grid;
    align-content: end;
    justify-items: start;
    gap: 2px;
    min-width: 0;
    padding: 16px 14px 14px;

    strong {
      max-width: 100%;
      color: var(--lab-text);
    }

    span {
      max-width: 100%;
      color: var(--lab-faint);
    }
  }

  .cover {
    display: block;
    overflow: hidden;
    width: 56px;
    height: 56px;
    margin-bottom: 8px;
    border-radius: 14px;
    cursor: pointer;
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
    transition: transform 0.2s ease;

    &:hover {
      transform: translateY(-2px);
    }
  }

  .game[data-winner] .cover {
    box-shadow:
      0 0 0 2px var(--lab-accent),
      0 10px 22px -10px rgba(255, 180, 31, 0.6);
  }

  .remove {
    position: absolute;
    top: 12px;
    right: 10px;
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 999px;
    color: var(--lab-faint);
    cursor: pointer;
    transition:
      background 0.15s ease,
      color 0.15s ease;

    &:hover {
      background: var(--lab-raised);
      color: var(--lab-text);
    }
  }

  .groupRow {
    border-top: 1px solid var(--lab-line-soft);
    background: var(--lab-raised);

    span {
      position: sticky;
      left: 0;
      grid-column: 1 / -1;
      justify-self: start;
      padding: 10px 16px;
      color: var(--lab-accent);
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }
  }

  .row {
    border-top: 1px solid var(--lab-line-soft);
  }

  .label {
    display: flex;
    align-items: center;
    padding: 14px 16px;
    color: var(--lab-muted);
  }

  .cell {
    display: grid;
    align-content: center;
    gap: 8px;
    min-width: 0;
    padding: 14px;
    color: var(--lab-text);
    font-variant-numeric: tabular-nums;
    overflow-wrap: break-word;
  }

  .value {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .num {
    min-width: 0;
    color: var(--lab-text);
  }

  .cell[data-best] .num,
  .metric li[data-best] .num {
    color: var(--lab-accent);
  }

  .sub {
    color: var(--lab-faint);
  }

  .info {
    margin-left: auto;
  }

  .crown {
    flex: none;
    color: var(--lab-accent);
  }

  /* A bar in the colour of its place in the row: green the best, red the worst. */
  .bar {
    display: block;
    overflow: hidden;
    height: 6px;
    border-radius: 999px;
    background: var(--lab-high);

    i {
      display: block;
      height: 100%;
      border-radius: inherit;
      background: var(--scale, var(--lab-faint));
      transition: width 0.4s ease;
    }
  }

  .actionsRow .cell {
    align-content: start;
    gap: 6px;

    a,
    button {
      width: 100%;
      min-width: 0;
      min-height: 38px;
      padding: 0 10px;
      font-size: 13px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .skeleton,
    .progressIcon {
      animation: none;
    }
  }
</style>
