<template>
  <section
    :class="$style.root"
    data-testid="daily-tops"
  >
    <header :class="$style.head">
      <div class="flex min-w-0 flex-col gap-2">
        <span
          class="lab-eyebrow"
          :class="$style.eyebrow"
        >
          <i
            class="lab-live"
            aria-hidden="true"
          ></i>
          <span>{{ t('Today in the lab · %s', [dateLabel]) }}</span>
        </span>
        <h2 class="text-headline-lg mb:text-headline-md">{{ t('Top tactics and games of the day') }}</h2>
      </div>
      <span
        class="lab-chip"
        :class="$style.meta"
      >
        <BrickIcon
          name="clock"
          class="size-3.5"
        />
        {{
          search.status.value === 'running'
            ? t('Running today: %s of %s sessions', [
                formatNumber(search.done.value * SESSIONS),
                formatNumber(items.length * SESSIONS),
              ])
            : t('New run in %s · seed %s', [countdown, seed])
        }}
      </span>
    </header>
    <LabChoiceChips
      v-model="tab"
      :class="$style.tabs"
      :options="[
        { label: t('All strategies today'), value: 'tactics' },
        { label: t('Top games today'), value: 'games' },
      ]"
      testid="daily-tops-tab"
    />
    <div :class="$style.columns">
      <div
        class="lab-card"
        :class="$style.column"
        :data-off="tab !== 'tactics' || undefined"
      >
        <h3 class="text-title-md">
          <BrickIcon
            name="layers"
            class="size-5"
          />
          {{ t('All strategies today') }}
        </h3>
        <ol :class="$style.list">
          <template v-if="tactics.length">
            <li
              v-for="(row, index) in tactics"
              :key="row.tactic"
              :class="$style.row"
              :style="{ '--share': row.share / (tactics[0]?.share || 1) }"
              :data-scale="getScaleTone(row.share, tacticRange.min, tacticRange.max)"
            >
              <span
                class="text-title-sm"
                :class="$style.place"
              >
                {{ index + 1 }}
              </span>
              <span class="flex min-w-0 flex-col gap-0.5">
                <span class="flex min-w-0 items-center gap-2">
                  <NuxtLink
                    :to="
                      localePath(TACTIC_PAGES.includes(row.tactic) ? `/strategies/${row.tactic}` : '/strategies')
                    "
                    class="truncate text-title-sm"
                    :class="$style.name"
                  >
                    {{ labels.strategy(row.tactic) }}
                  </NuxtLink>
                  <LabTacticInfo :tactic="row.tactic" />
                </span>
                <span class="truncate text-body-2xs">
                  {{ t('best in %s · %s', [row.bestGame.title, formatPercent(row.bestShare, 0)]) }}
                </span>
              </span>
              <strong class="text-title-md">{{ formatPercent(row.share, 0) }}</strong>
            </li>
          </template>
          <template v-else>
            <li
              v-for="index in ALL_TACTICS.length"
              :key="index"
              :class="$style.skeleton"
            ></li>
          </template>
        </ol>
        <div :class="$style.foot">
          <span class="text-body-2xs">
            {{ t('Average share of sessions that reached +50% across %s games.', [FEATURED_GAMES.length]) }}
          </span>
          <NuxtLink
            :to="localePath('/strategies')"
            class="text-body-strong-xs"
            :class="$style.all"
          >
            {{ t('How each strategy works') }}
            <BrickIcon
              name="arrow-right"
              class="size-4"
            />
          </NuxtLink>
        </div>
      </div>
      <div
        class="lab-card"
        :class="$style.column"
        :data-off="tab !== 'games' || undefined"
      >
        <h3 class="text-title-md">
          <BrickIcon
            name="trophy2"
            class="size-5"
          />
          {{ t('Top games today') }}
        </h3>
        <ol :class="$style.list">
          <template v-if="games.length">
            <li
              v-for="(row, index) in topGames"
              :key="row.game.alias"
              :class="$style.row"
              :style="{ '--share': row.share / (games[0]?.share || 1) }"
              :data-scale="getScaleTone(row.share, gameRange.min, gameRange.max)"
            >
              <span
                class="text-title-sm"
                :class="$style.place"
              >
                {{ index + 1 }}
              </span>
              <button
                type="button"
                :class="$style.game"
                @click="openGame(row.game)"
              >
                <img
                  :src="getGameCover(row.game)"
                  :alt="row.game.title"
                  aria-hidden="true"
                  width="40"
                  height="40"
                  loading="lazy"
                />
                <span class="flex min-w-0 flex-col gap-0.5 text-left">
                  <span
                    class="truncate text-title-sm"
                    :class="$style.name"
                  >
                    {{ row.game.title }}
                  </span>
                  <span class="truncate text-body-2xs">
                    {{
                      t('%s · %s', [
                        labels.strategy(row.tactic),
                        isFeatured(row.game) ? t('Recommended') : row.game.provider,
                      ])
                    }}
                  </span>
                </span>
              </button>
              <strong class="text-title-md">{{ formatPercent(row.share, 0) }}</strong>
            </li>
          </template>
          <template v-else>
            <li
              v-for="index in ALL_TACTICS.length"
              :key="index"
              :class="$style.skeleton"
            ></li>
          </template>
        </ol>
        <div :class="$style.foot">
          <span class="text-body-2xs">
            {{ t('Share of sessions that reached +50% with the best strategy of the day.') }}
          </span>
          <button
            v-if="games.length > ALL_TACTICS.length"
            type="button"
            class="text-body-strong-xs"
            :class="$style.all"
            data-testid="daily-tops-all"
            @click="allRef?.showModal()"
          >
            {{ t('View all %s games', [games.length]) }}
            <BrickIcon
              name="arrow-right"
              class="size-4"
            />
          </button>
        </div>
      </div>
    </div>

    <dialog
      ref="allRef"
      :class="$style.dialog"
      :aria-label="t('Top games today')"
      data-testid="daily-tops-dialog"
      @click.self="allRef?.close()"
    >
      <header :class="$style.dialogHead">
        <div class="flex min-w-0 flex-col gap-1">
          <h3 class="text-title-lg">{{ t('Top games today') }}</h3>
          <span class="text-body-xs">
            {{ t('Share of sessions that reached +50% with the best strategy of the day.') }}
          </span>
        </div>
        <button
          type="button"
          :class="$style.close"
          :aria-label="t('Close')"
          @click="allRef?.close()"
        >
          <BrickIcon
            name="close"
            class="size-5"
          />
        </button>
      </header>
      <ol :class="[$style.list, $style.dialogList]">
        <li
          v-for="(row, index) in games"
          :key="row.game.alias"
          :class="$style.row"
          :style="{ '--share': row.share / (games[0]?.share || 1) }"
          :data-scale="getScaleTone(row.share, gameRange.min, gameRange.max)"
        >
          <span
            class="text-title-sm"
            :class="$style.place"
          >
            {{ index + 1 }}
          </span>
          <button
            type="button"
            :class="$style.game"
            @click="openFromAll(row.game)"
          >
            <img
              :src="getGameCover(row.game)"
              :alt="row.game.title"
              aria-hidden="true"
              width="40"
              height="40"
              loading="lazy"
            />
            <span class="flex min-w-0 flex-col gap-0.5 text-left">
              <span
                class="truncate text-title-sm"
                :class="$style.name"
              >
                {{ row.game.title }}
              </span>
              <span class="truncate text-body-2xs">
                {{
                  t('%s · %s', [
                    labels.strategy(row.tactic),
                    isFeatured(row.game) ? t('Recommended') : row.game.provider,
                  ])
                }}
              </span>
            </span>
          </button>
          <strong class="text-title-md">{{ formatPercent(row.share, 0) }}</strong>
        </li>
      </ol>
    </dialog>
  </section>
</template>

<script setup lang="ts">
  // Today's lab run: every strategy plays every Spinarium Original and PoggiPlay game at its own RTP on the date
  // seed (utils/daily.ts), so the tops change every day and stay reproducible.
  import type { SearchItem } from '@/workers/search.worker'

  import {
    type CatalogGame,
    FEATURED_GAMES,
    getGameCover,
    getGameRtp,
    isFeatured,
    toPlayGame,
  } from '@/data/catalog'
  import { ALL_TACTICS, getDefaultTarget, getLabConfig, TACTIC_PAGES } from '@/data/lab'
  import { type StrategyId } from '@/data/site'
  import { getDailySeed, getMsToNextDay } from '@/utils/daily'
  import { getScaleRange, getScaleTone } from '@/utils/scale'

  const SESSIONS = 1000
  const RUN_MS = 3000

  const { localePath, t } = useLocale()
  const labels = useLabels()
  const { formatNumber, formatPercent, numberLocale } = useMarket()
  const { track } = useAnalytics()
  const sheet = useGameSheet()
  const search = useSearch()
  const allRef = ref<HTMLDialogElement>()
  /** On narrow screens the two lists share one place, switched by tabs. */
  const tab = ref<'games' | 'tactics'>('tactics')

  // The moment of the prerender first, so the browser hydrates the same date, seed and countdown the HTML shows;
  // onMounted moves it to the visitor's clock (a new day reruns the tops).
  const renderedAt = useState('daily-tops-rendered-at', () => Date.now())
  const now = ref(new Date(renderedAt.value))
  const seed = computed(() => getDailySeed(now.value))
  const dateLabel = computed(() =>
    new Intl.DateTimeFormat(numberLocale.value, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(
      now.value,
    ),
  )
  const countdown = computed(() => {
    const minutes = Math.ceil(getMsToNextDay(now.value) / 60_000)
    return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`
  })

  const plays = FEATURED_GAMES.map((game) => ({ game, play: toPlayGame(game) }))

  const items = computed((): SearchItem[] =>
    plays.flatMap(({ game, play }, index) =>
      ALL_TACTICS.map((tactic) => ({
        config: getLabConfig(
          play,
          {
            budget: 100,
            game: play.id,
            goal: 'half',
            // The strategies of one game share its sessions, so they compare like for like.
            seed: seed.value + index * 1000,
            sessions: SESSIONS,
            strategy: tactic,
            target: getDefaultTarget(play).id,
          },
          getGameRtp(game),
        ),
        id: `${game.alias}|${tactic}`,
      })),
    ),
  )

  const shares = computed(() =>
    search.status.value === 'done'
      ? search.results.value.flatMap((result) => {
          const [alias, tactic] = result.id.split('|') as [string, StrategyId]
          const game = FEATURED_GAMES.find((item) => item.alias === alias)
          return game ? [{ game, share: result.goalShare, tactic }] : []
        })
      : [],
  )

  const tactics = computed(() =>
    ALL_TACTICS.flatMap((tactic) => {
      const rows = shares.value.filter((row) => row.tactic === tactic)
      const top = rows.toSorted((left, right) => right.share - left.share)[0]
      if (!top) {
        return []
      }
      const share = rows.reduce((sum, row) => sum + row.share, 0) / rows.length
      return [{ bestGame: top.game, bestShare: top.share, share, tactic }]
    }).toSorted((left, right) => right.share - left.share),
  )

  const games = computed(() =>
    FEATURED_GAMES.flatMap((game) => {
      const top = shares.value
        .filter((row) => row.game.alias === game.alias)
        .toSorted((left, right) => right.share - left.share)[0]
      return top ? [{ game, share: top.share, tactic: top.tactic }] : []
    }).toSorted((left, right) => right.share - left.share),
  )
  const topGames = computed(() => games.value.slice(0, ALL_TACTICS.length))
  const tacticRange = computed(() => getScaleRange(tactics.value.map((row) => row.share)))
  const gameRange = computed(() => getScaleRange(games.value.map((row) => row.share)))

  function openFromAll(game: CatalogGame): void {
    allRef.value?.close()
    openGame(game)
  }

  function openGame(game: CatalogGame): void {
    track({ event: 'daily_tops_open', game: game.alias })
    sheet.open(game)
  }

  let clock: ReturnType<typeof setInterval> | undefined

  onMounted(async () => {
    now.value = new Date()
    clock = setInterval(() => {
      now.value = new Date()
    }, 60_000)
    await search.run(items.value, RUN_MS)
  })

  onBeforeUnmount(() => clearInterval(clock))
</script>

<style module>
  .root {
    display: grid;
    gap: 24px;

    @media (max-width: 600px) {
      gap: 16px;
    }
  }

  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 12px;

    h2 {
      color: var(--lab-text);
    }
  }

  .eyebrow {
    gap: 12px;
  }

  .meta {
    font-variant-numeric: tabular-nums;
  }

  .tabs {
    display: none !important;

    @media (max-width: 860px) {
      display: flex !important;
    }
  }

  .columns {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;

    @media (max-width: 860px) {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  /* Each list is a card: the heading, the ranked rows and a note with the link. */
  .column {
    display: grid;
    align-content: start;
    gap: 4px;
    padding: 24px 24px 20px;

    h3 {
      display: flex;
      align-items: center;
      gap: 10px;
      padding-bottom: 8px;
      color: var(--lab-text);

      svg {
        color: var(--lab-accent);
      }
    }

    > span,
    .foot > span {
      color: var(--lab-faint);
    }

    @media (max-width: 860px) {
      h3 {
        display: none;
      }

      &[data-off] {
        display: none;
      }
    }

    @media (max-width: 600px) {
      padding: 8px 14px 16px;
      border-radius: 20px;
    }
  }

  /* Rows without boxes: thin separators, and under each name a gold bar of its share against the leader. */
  .list {
    display: grid;
  }

  .row {
    position: relative;
    display: grid;
    grid-template-columns: 24px minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    min-height: 58px;
    padding: 6px 4px 12px;
    border-bottom: 1px solid var(--lab-line-soft);
    animation: rise 0.35s ease-out backwards;

    &::after {
      position: absolute;
      bottom: 4px;
      left: 40px;
      width: calc((100% - 40px) * var(--share, 0));
      height: 3px;
      border-radius: 3px;
      background: color-mix(in srgb, var(--scale, var(--lab-faint)) 70%, transparent);
      content: '';
      transform-origin: left;
      animation: grow 0.6s ease-out backwards;
    }

    span {
      color: var(--lab-muted);
    }

    strong {
      color: var(--scale, var(--lab-text));
      font-variant-numeric: tabular-nums;
    }

    @media (max-width: 600px) {
      min-height: 52px;
    }
  }

  .row:first-child .place {
    background: var(--lab-accent-fill);
    color: var(--lab-ink) !important;
  }

  /* All games of the day: a modal list, the same rows as the top. */
  .dialog {
    overflow: hidden;
    width: min(560px, calc(100vw - 24px));
    max-height: calc(100dvh - 48px);
    margin: auto;
    padding: 0;
    border: 1px solid var(--lab-line-soft);
    border-radius: 24px;
    background: var(--lab-surface);
    box-shadow: 0 40px 80px -30px rgba(0, 0, 0, 0.9);
    color: var(--lab-text);

    &::backdrop {
      background: rgba(5, 6, 10, 0.72);
      backdrop-filter: blur(6px);
    }

    &[open] {
      display: grid;
      grid-template-rows: auto minmax(0, 1fr);
      animation: dialogIn 0.2s ease;
    }

    @media (max-width: 600px) {
      width: 100vw;
      max-width: 100vw;
      max-height: 88dvh;
      margin: auto 0 0;
      border-radius: 24px 24px 0 0;
    }
  }

  .dialogHead {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    padding: 20px 20px 12px;
    border-bottom: 1px solid var(--lab-line-soft);

    span {
      color: var(--lab-faint);
    }
  }

  .dialogList {
    overflow-y: auto;
    padding: 4px 16px 16px;
    overscroll-behavior: contain;
  }

  .close {
    display: grid;
    flex: none;
    place-items: center;
    width: 40px;
    height: 40px;
    border: 1px solid var(--lab-line);
    border-radius: 12px;
    color: var(--lab-text);
    cursor: pointer;

    &:hover {
      background: var(--lab-raised);
    }
  }

  @keyframes dialogIn {
    from {
      opacity: 0;
      transform: translateY(12px);
    }
  }

  .place {
    display: grid;
    width: 24px;
    height: 24px;
    place-items: center;
    border-radius: 8px;
    background: var(--lab-raised);
    color: var(--lab-muted) !important;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
  }

  .name {
    color: var(--lab-text) !important;
  }

  .game {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    color: inherit;
    cursor: pointer;

    img {
      flex: none;
      width: 36px;
      height: 36px;
      border-radius: 10px;
      object-fit: cover;
    }
  }

  .foot {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 12px;
    margin-top: 12px;
  }

  .all {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--lab-accent);
    cursor: pointer;
  }

  .skeleton {
    height: 58px;
    border-bottom: 1px solid var(--lab-line-soft);
    background: linear-gradient(90deg, transparent, var(--lab-raised), transparent);
    background-size: 200% 100%;
    animation: shimmer 1.4s linear infinite;
  }

  @keyframes grow {
    from {
      transform: scaleX(0);
    }
  }

  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(6px);
    }

    to {
      opacity: 1;
      transform: none;
    }
  }

  @keyframes shimmer {
    from {
      background-position: 200% 0;
    }

    to {
      background-position: -200% 0;
    }
  }
</style>
