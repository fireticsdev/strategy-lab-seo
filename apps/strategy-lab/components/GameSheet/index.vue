<template>
  <dialog
    ref="dialogRef"
    :class="$style.dialog"
    :aria-label="game?.title"
    @close="sheet.close()"
    @click.self="dialogRef?.close()"
  >
    <div
      v-if="game && play"
      :class="$style.sheet"
      data-testid="game-sheet"
    >
      <header :class="$style.hero">
        <img
          :src="cover"
          alt=""
          :class="$style.backdrop"
          aria-hidden="true"
        />
        <span :class="$style.poster">
          <LabGameArt
            v-if="game.original"
            :slug="game.alias"
          />
          <LabGameCover
            v-else
            :id="game.id"
            :title="game.title"
            :image="cover"
            :category="game.category"
          />
        </span>
        <div :class="$style.heading">
          <span
            class="text-body-strong-xs"
            :class="$style.provider"
          >
            {{ isFeatured(game) ? t('Recommended game') : game.provider }}
          </span>
          <h2 class="text-headline-sm">{{ game.title }}</h2>
          <div :class="$style.facts">
            <span class="text-body-strong-xs">RTP {{ formatPercent(rtp, 2) }}</span>
            <span class="text-body-strong-xs">
              {{ t('House keeps %s of %s', [money(100 * (1 - rtp)), money(100)]) }}
            </span>
          </div>
        </div>
        <button
          type="button"
          :class="$style.close"
          :aria-label="t('Close')"
          data-testid="game-sheet-close"
          @click="dialogRef?.close()"
        >
          <BrickIcon
            name="close"
            class="size-5"
          />
        </button>
      </header>

      <div :class="$style.body">
        <section
          :class="$style.strategy"
          data-testid="game-sheet-strategy"
        >
          <div
            v-if="!picked"
            :class="$style.thinking"
            role="status"
            data-testid="game-sheet-thinking"
          >
            <span
              :class="$style.pulse"
              aria-hidden="true"
            >
              <BrickIcon
                name="sparkles"
                class="size-5"
              />
            </span>
            <span class="flex min-w-0 flex-col gap-0.5">
              <span
                class="text-body-2xs"
                :class="$style.label"
              >
                {{ t('AI recommends') }}
              </span>
              <strong class="text-title-sm">
                {{ t('Checking %s options…', [formatNumber(optionCount)]) }}
              </strong>
            </span>
            <span
              :class="$style.bar"
              :style="{ '--progress': search.progress.value }"
              aria-hidden="true"
            ></span>
          </div>
          <template v-else>
            <LazyLabTacticPick
              v-model="tactic"
              :label="tactic === picked ? t('AI recommends') : t('Your strategy')"
              :play="canLinkGames ? sheetGame : undefined"
              testid="game-sheet-tactic"
            >
              <p
                v-if="share !== undefined"
                class="text-body-xs"
                :class="$style.note"
                data-testid="game-sheet-share"
              >
                <strong>{{ formatPercent(share, 1) }}</strong>
                {{ labLabels.goalShare(GOAL, BUDGET) }}
                <button
                  v-if="tactic !== picked"
                  type="button"
                  class="text-body-strong-xs"
                  :class="$style.back"
                  data-testid="game-sheet-ai-pick"
                  @click="tactic = picked"
                >
                  {{ t('AI pick: %s', [labels.strategy(picked)]) }}
                </button>
              </p>
            </LazyLabTacticPick>
            <NuxtLink
              :to="analysisLink"
              class="lab-btn lab-btn--ghost lab-btn--wide"
              data-testid="game-sheet-run"
            >
              <BrickIcon
                name="chart-bar"
                class="size-5"
              />
              {{ t('Analysis of %s', [labels.strategy(tactic)]) }}
            </NuxtLink>
          </template>
        </section>

        <div :class="$style.tiles">
          <NuxtLink
            v-if="predictorPath"
            :to="localePath(predictorPath)"
            :class="$style.tile"
            data-testid="game-sheet-predictor"
            @click="predictorGame = game.alias"
          >
            <span :class="$style.icon">
              <BrickIcon
                name="brain"
                class="size-5"
              />
            </span>
            <span :class="$style.copy">
              <strong
                class="text-title-xs"
                :class="$style.name"
              >
                {{ t('AI predictor') }}
                <LabNewBadge />
              </strong>
              <span class="text-body-2xs">{{ t('Next 10 rounds') }}</span>
            </span>
          </NuxtLink>
          <NuxtLink
            v-else
            :to="pickerLink"
            :class="$style.tile"
            data-testid="game-sheet-ai"
          >
            <span :class="$style.icon">
              <BrickIcon
                name="sparkles"
                class="size-5"
              />
            </span>
            <span :class="$style.copy">
              <strong class="text-title-xs">{{ t('AI strategy') }}</strong>
              <span class="text-body-2xs">{{ t('Your budget and goal') }}</span>
            </span>
          </NuxtLink>
          <button
            type="button"
            :class="$style.tile"
            :data-on="inCompare || undefined"
            :disabled="!inCompare && compare.isFull.value"
            data-testid="game-sheet-compare"
            @click="compare.toggle(game)"
          >
            <span :class="$style.icon">
              <BrickIcon
                :name="inCompare ? 'check' : 'scale'"
                class="size-5"
              />
            </span>
            <span :class="$style.copy">
              <strong class="text-title-xs">{{ inCompare ? t('In the comparison') : t('Compare') }}</strong>
              <span class="text-body-2xs">
                {{ t('%s of %s games', [compare.games.value.length, MAX_COMPARE]) }}
              </span>
            </span>
          </button>
        </div>

        <button
          v-if="canLinkGames"
          type="button"
          class="lab-btn lab-btn--wide"
          data-testid="game-sheet-play"
          @click="playGame"
        >
          <BrickIcon
            name="play-fill"
            class="size-5"
          />
          {{ t('Play %s', [game.title]) }}
        </button>

        <p
          class="text-body-2xs"
          :class="$style.foot"
        >
          {{
            canLinkGames
              ? t('%s+ · Results are simulations.', [market.minAge])
              : t('No game link for %s: access is not confirmed.', [countryName(country)])
          }}
        </p>
      </div>
    </div>
  </dialog>
</template>

<script setup lang="ts">
  // The game sheet: one place for everything a visitor can do with a game. On open the AI runs every strategy
  // and bet of the game (same plan as the comparison: $100, goal +50%) and shows the one that reached the goal
  // in most sessions, with its moves; the visitor can change it and test it. Below: the predictor for an
  // Original, the comparison list, and Play at the very bottom. Opened by useGameSheet() from any game card;
  // mounted once in the default layout.
  import type { StrategyId } from '@/data/site'
  import type { SearchItem } from '@/workers/search.worker'

  import { MAX_COMPARE } from '@/composables/compare'
  import {
    type CatalogGame,
    getGameCover,
    getGamePath,
    getGameRtp,
    getPredictorPath,
    isFeatured,
    toPlayGame,
  } from '@/data/catalog'
  import { ALL_TACTICS, getLabConfig, LAB_SEARCH_SESSIONS, LAB_SEED, type LabGoal } from '@/data/lab'

  const BUDGET = 100
  const GOAL: LabGoal = 'half'
  const THINK_MS = 1200

  const { localePath, t } = useLocale()
  const labels = useLabels()
  const labLabels = useLabLabels()
  const { canLinkGames, country, countryName, formatNumber, formatPercent, market } = useMarket()
  const { money } = useCurrency()
  const sheet = useGameSheet()
  const compare = useCompare()
  const predictorGame = usePredictorGame()
  const spinarium = useSpinarium()
  const search = useSearch()
  const route = useRoute()
  const dialogRef = ref<HTMLDialogElement>()
  const tactic = ref<StrategyId>('martingale')
  const picked = ref<StrategyId>()
  let checked = ''

  const game = computed(() => sheet.game.value)
  const play = computed(() => (game.value ? toPlayGame(game.value) : null))
  const cover = computed(() => (game.value ? getGameCover(game.value) : ''))
  const rtp = computed(() => (game.value ? getGameRtp(game.value) : 0))
  const inCompare = computed(() => Boolean(game.value && compare.has(game.value)))
  const optionCount = computed(() => ALL_TACTICS.length * (play.value?.targets.length ?? 1))
  const predictorPath = computed(() => (game.value ? getPredictorPath(game.value) : undefined))
  const share = computed(() => shareOf(tactic.value))
  /** The strategy sheet opened from here plays the strategy in this game. */
  const sheetGame = computed(() =>
    game.value
      ? {
          path: getGamePath(game.value),
          target: game.value.original ? game.value.alias : 'catalog_game',
          title: game.value.title,
        }
      : undefined,
  )
  const pickerLink = computed(() => localePath(`/picker?game=${game.value?.alias ?? ''}&run=1`))
  const analysisLink = computed(() =>
    localePath(`/analysis?game=${game.value?.alias ?? ''}&tactic=${tactic.value}&run=1`),
  )

  function playGame(): void {
    const current = game.value
    if (!current) {
      return
    }
    dialogRef.value?.close()
    // The sheet lives in the layout and opens on any page: the click belongs to the page it was opened on, so
    // registrations (utm_content) line up with the landing page, not with the catalogue.
    spinarium.openHere(getGamePath(current), current.original ? current.alias : 'catalog_game')
  }

  async function recommend(next: CatalogGame): Promise<void> {
    checked = next.alias
    picked.value = undefined
    const model = toPlayGame(next)
    const gameRtp = getGameRtp(next)
    const items: SearchItem[] = ALL_TACTICS.flatMap((strategy) =>
      model.targets.map((target) => ({
        config: getLabConfig(
          model,
          {
            budget: BUDGET,
            game: model.id,
            goal: GOAL,
            seed: LAB_SEED,
            sessions: LAB_SEARCH_SESSIONS,
            strategy,
            target: target.id,
          },
          gameRtp,
        ),
        id: `${strategy}|${target.id}`,
      })),
    )
    await search.run(items, THINK_MS)
    if (checked !== next.alias) {
      return
    }
    const best = ALL_TACTICS.toSorted((left, right) => (shareOf(right) ?? 0) - (shareOf(left) ?? 0))[0]
    picked.value = best
    tactic.value = best
  }

  /** Best share of sessions that reached the goal for a strategy, over the bets of the game. */
  function shareOf(strategy: StrategyId): number | undefined {
    const shares = search.results.value
      .filter((result) => result.id.startsWith(`${strategy}|`))
      .map((result) => result.goalShare)
    return shares.length > 0 ? Math.max(...shares) : undefined
  }

  watch(game, async (next) => {
    if (!next) {
      dialogRef.value?.close()
      return
    }
    await nextTick()
    if (!dialogRef.value?.open) {
      dialogRef.value?.showModal()
    }
    if (next.alias !== checked) {
      await recommend(next)
    }
  })

  watch(
    () => route.fullPath,
    () => dialogRef.value?.close(),
  )
</script>

<style module>
  .dialog {
    overflow: hidden auto;
    width: min(640px, calc(100vw - 24px));
    max-height: calc(100dvh - 48px);
    margin: auto;
    padding: 0;
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 28px;
    background: var(--lab-glass), rgba(16, 18, 28, 0.97);
    box-shadow:
      var(--lab-glass-edge),
      0 40px 80px -30px rgba(0, 0, 0, 0.9);
    color: var(--lab-text);

    &::backdrop {
      background: rgba(5, 6, 14, 0.72);
      backdrop-filter: blur(6px);
    }

    &[open] {
      animation: sheetIn 0.22s ease;
    }

    @media (max-width: 600px) {
      width: 100vw;
      max-width: 100vw;
      max-height: 92dvh;
      margin: auto 0 0;
      border-radius: 24px 24px 0 0;
    }
  }

  @keyframes sheetIn {
    from {
      opacity: 0;
      transform: translateY(16px) scale(0.98);
    }
  }

  .sheet {
    display: grid;
  }

  .hero {
    position: relative;
    display: grid;
    grid-template-columns: 112px minmax(0, 1fr) auto;
    align-items: end;
    gap: 18px;
    overflow: hidden;
    padding: 24px 20px 20px 24px;

    @media (max-width: 600px) {
      grid-template-columns: 84px minmax(0, 1fr) auto;
      gap: 14px;
      padding: 18px 14px 16px 16px;
    }
  }

  .backdrop {
    position: absolute;
    inset: -40px;
    width: calc(100% + 80px);
    height: calc(100% + 80px);
    object-fit: cover;
    opacity: 0.45;
    filter: blur(36px) saturate(1.3);
  }

  .hero::after {
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, rgba(16, 18, 28, 0.2), rgba(16, 18, 28, 0.95));
    content: '';
  }

  .poster {
    position: relative;
    z-index: 1;
    display: block;
    overflow: hidden;
    aspect-ratio: 1;
    border-radius: 22px;
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.14),
      0 20px 40px -18px rgba(0, 0, 0, 0.9);
  }

  .heading {
    position: relative;
    z-index: 1;
    display: grid;
    gap: 6px;
    min-width: 0;

    h2 {
      overflow: hidden;
      color: #ffffff;
      text-overflow: ellipsis;
    }
  }

  .provider {
    color: var(--lab-accent);
  }

  .facts {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;

    span {
      padding: 4px 10px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 999px;
      background: rgba(8, 9, 16, 0.45);
      color: #ffffff;
      backdrop-filter: blur(8px);
    }
  }

  .close {
    position: relative;
    z-index: 1;
    display: grid;
    align-self: start;
    place-items: center;
    width: 40px;
    height: 40px;
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 12px;
    background: rgba(0, 0, 0, 0.35);
    color: #ffffff;
    cursor: pointer;
    backdrop-filter: blur(8px);
  }

  .body {
    display: grid;
    gap: 14px;
    padding: 4px 24px 24px;

    @media (max-width: 600px) {
      padding: 4px 14px 18px;
    }
  }

  .strategy {
    display: grid;
    gap: 12px;
  }

  /* While the AI runs the strategies: a short line and a gold progress bar. */
  .thinking {
    display: grid;
    grid-template-columns: 40px minmax(0, 1fr);
    align-items: center;
    gap: 10px 12px;
    padding: 6px 0;
  }

  .pulse {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: var(--lab-accent-soft);
    color: var(--lab-accent);
    animation: pulse 1s ease-in-out infinite alternate;
  }

  @keyframes pulse {
    to {
      opacity: 0.45;
    }
  }

  .label {
    color: var(--lab-accent);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .bar {
    position: relative;
    overflow: hidden;
    grid-column: 1 / -1;
    height: 4px;
    border-radius: 999px;
    background: var(--lab-raised);

    &::after {
      position: absolute;
      inset: 0;
      border-radius: inherit;
      background: var(--lab-accent-fill);
      content: '';
      transform: scaleX(var(--progress, 0));
      transform-origin: left;
      transition: transform 0.2s ease;
    }
  }

  .note {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 6px;
    color: var(--lab-muted);

    strong {
      color: var(--lab-gain);
    }
  }

  .back {
    color: var(--lab-accent);
    cursor: pointer;

    &:hover {
      text-decoration: underline;
    }
  }

  .name {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  /* Two quick actions side by side: compact tiles, one line of detail each. */
  .tiles {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  .tile {
    display: grid;
    grid-template-columns: 40px minmax(0, 1fr);
    align-items: center;
    gap: 10px;
    min-width: 0;
    padding: 12px;
    border-radius: 16px;
    background: var(--lab-raised);
    color: var(--lab-text);
    text-align: left;
    cursor: pointer;
    transition: background 0.15s ease;

    &:hover {
      background: var(--lab-high);
    }

    &:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    &[data-on] {
      box-shadow: inset 0 0 0 1px var(--lab-accent-line);
    }
  }

  .icon {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: var(--lab-accent-soft);
    color: var(--lab-accent);
  }

  .copy {
    display: grid;
    gap: 2px;
    min-width: 0;

    > span {
      color: var(--lab-muted);
    }
  }

  .foot {
    color: var(--lab-faint);
  }

  @media (prefers-reduced-motion: reduce) {
    .dialog[open],
    .pulse {
      animation: none;
    }
  }
</style>
