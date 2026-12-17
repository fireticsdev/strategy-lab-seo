<template>
  <dialog
    ref="dialogRef"
    :class="$style.dialog"
    :aria-label="tactic ? labels.strategy(tactic) : undefined"
    @close="sheet.close()"
    @click.self="dialogRef?.close()"
  >
    <div
      v-if="tactic && info"
      :class="$style.sheet"
      data-testid="tactic-sheet"
    >
      <header :class="$style.head">
        <span :class="$style.icon">
          <BrickIcon
            :name="tacticCopy.icon(tactic)"
            class="size-6"
          />
        </span>
        <strong class="min-w-0 text-headline-sm">{{ labels.strategy(tactic) }}</strong>
        <button
          type="button"
          :class="$style.close"
          :aria-label="t('Close')"
          data-testid="tactic-sheet-close"
          @click="dialogRef?.close()"
        >
          <BrickIcon
            name="close"
            class="size-5"
          />
        </button>
      </header>

      <div :class="$style.tags">
        <span class="lab-chip">{{ tacticCopy.level(tactic) }}</span>
        <span class="lab-chip">{{ tacticCopy.trigger(tactic) }}</span>
      </div>

      <LazyLabTacticMoves
        :tactic="tactic"
        compact
        testid="tactic-sheet-moves"
      />

      <LazyLabTacticDemo
        :tactic="tactic"
        testid="tactic-sheet"
      />

      <dl :class="$style.points">
        <div>
          <dt class="text-title-xs">
            <BrickIcon
              name="sparkles"
              class="size-4"
            />
            {{ t('What it gives') }}
          </dt>
          <dd class="text-body-sm">{{ info.gives }}</dd>
        </div>
        <div data-warn>
          <dt class="text-title-xs">
            <BrickIcon
              name="alert"
              class="size-4"
            />
            {{ t('Watch out') }}
          </dt>
          <dd class="text-body-sm">{{ info.watch }}</dd>
        </div>
      </dl>

      <footer :class="$style.actions">
        <button
          v-if="game && canLinkGames"
          type="button"
          class="lab-btn lab-btn--wide"
          :class="$style.play"
          data-testid="tactic-sheet-game-play"
          @click="playGame"
        >
          <BrickIcon
            name="play-fill"
            class="size-5"
          />
          {{ t('Play %s with this strategy', [game.title]) }}
        </button>
        <NuxtLink
          v-else
          :to="gamesLink"
          class="lab-btn lab-btn--wide"
          :class="$style.play"
          data-testid="tactic-sheet-games"
        >
          <BrickIcon
            name="play-fill"
            class="size-5"
          />
          {{ t('Pick a game and play') }}
        </NuxtLink>
      </footer>
    </div>
  </dialog>
</template>

<script setup lang="ts">
  // The essence of a betting system in one sheet: the moves, the same step-by-step demo as the strategy page
  // (LabTacticDemo), what it gives, what to watch out for. The main button plays the strategy in the game the
  // sheet was opened from (age gate, UTM); opened without a game it leads to the strategy steps on the step
  // where a game is picked. Opened by components/TacticInfo and LabTacticPick from any place that names a
  // strategy.
  import { TACTIC_PAGES } from '@/data/lab'

  const route = useRoute()
  const { localePath, t } = useLocale()
  const labels = useLabels()
  const tacticCopy = useTacticCopy()
  const sheet = useTacticSheet()
  const gameSheet = useGameSheet()
  const spinarium = useSpinarium()
  const { canLinkGames } = useMarket()
  const dialogRef = ref<HTMLDialogElement>()

  const tactic = computed(() => sheet.tactic.value)
  const game = computed(() => sheet.game.value)
  const info = computed(() => (tactic.value ? tacticCopy.copy(tactic.value) : undefined))
  const hasPage = computed(() => Boolean(tactic.value && TACTIC_PAGES.includes(tactic.value)))
  const gamesLink = computed(() =>
    hasPage.value
      ? `${localePath(`/strategies/${tactic.value}`)}#games`
      : `${localePath('/strategies')}#tactic=${tactic.value}&step=games`,
  )

  /** Both sheets close first: the age gate opens over the page, not under a modal. */
  function playGame(): void {
    const current = game.value
    if (!current) {
      return
    }
    dialogRef.value?.close()
    gameSheet.close()
    spinarium.openHere(current.path, current.target)
  }

  watch(tactic, async (next) => {
    if (!next) {
      dialogRef.value?.close()
      return
    }
    await nextTick()
    if (!dialogRef.value?.open) {
      dialogRef.value?.showModal()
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
    border-radius: var(--lab-radius-lg);
    background: var(--lab-surface);
    box-shadow:
      0 0 0 1px var(--lab-line-soft),
      0 40px 80px -30px rgba(0, 0, 0, 0.9);
    color: var(--lab-text);
    overscroll-behavior: contain;

    &::backdrop {
      background: rgba(4, 6, 12, 0.76);
      backdrop-filter: blur(6px);
    }

    &[open] {
      animation: sheetIn 0.2s ease-out;
    }

    @media (max-width: 600px) {
      width: 100vw;
      max-width: 100vw;
      max-height: 92dvh;
      margin: auto 0 0;
      border-radius: var(--lab-radius-lg) var(--lab-radius-lg) 0 0;
    }
  }

  .sheet {
    display: grid;
    gap: 16px;
    padding: 20px;

    @media (max-width: 600px) {
      gap: 14px;
      padding: 16px 14px 20px;
    }
  }

  .head {
    display: grid;
    grid-template-columns: 48px minmax(0, 1fr) auto;
    align-items: start;
    gap: 14px;

    span {
      color: var(--lab-muted);
    }
  }

  .icon {
    display: grid;
    place-items: center;
    width: 48px;
    height: 48px;
    border-radius: 14px;
    background: var(--lab-accent-soft);
    color: var(--lab-accent) !important;
  }

  .close {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: var(--lab-raised);
    color: var(--lab-text);
    cursor: pointer;

    &:hover {
      background: var(--lab-high);
    }
  }

  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .points {
    display: grid;
    gap: 14px;

    dt {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 4px;
      color: var(--lab-text);

      svg {
        color: var(--lab-accent);
      }
    }

    dd {
      color: var(--lab-muted);
    }

    div[data-warn] dt svg {
      color: var(--lab-warn);
    }
  }

  .actions {
    display: grid;
    gap: 10px;
  }

  /* A game title can be long: the label may take two lines. */
  .play {
    padding-block: 10px;
    text-align: center;
    white-space: normal;
  }

  @keyframes sheetIn {
    from {
      opacity: 0;
      transform: translateY(12px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .dialog[open] {
      animation: none;
    }
  }
</style>
