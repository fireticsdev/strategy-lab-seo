<template>
  <div
    :class="$style.root"
    :data-testid="props.testid"
  >
    <div :class="$style.head">
      <div
        :class="$style.tabs"
        role="tablist"
        :aria-label="t('Game lists')"
      >
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          role="tab"
          class="text-body-strong-sm"
          :aria-selected="tab.id === kind"
          :data-testid="`${props.testid}-tab-${tab.id}`"
          @click="kind = tab.id"
        >
          <BrickIcon
            :name="tab.icon"
            class="size-4"
          />
          {{ tab.title }}
        </button>
      </div>
      <span
        class="text-body-2xs"
        :class="$style.source"
        data-testid="game-select-source"
      >
        {{ t('On each tile: the RTP of the game') }}
      </span>
    </div>

    <div
      :class="$style.tiles"
      role="radiogroup"
      :aria-label="t('Choose a game')"
    >
      <button
        v-for="(tile, index) in quick"
        :key="tile.game.id"
        type="button"
        role="radio"
        :aria-checked="tile.game.id === model.id"
        :class="$style.tile"
        @click="select(tile.game)"
      >
        <span :class="$style.cover">
          <img
            :src="tile.game.cover"
            :srcset="getTileSrcset(tile.game.cover)"
            :sizes="TILE_COVER_SIZES"
            :alt="tile.game.title"
            aria-hidden="true"
            width="104"
            height="104"
            :loading="index < PHONE_TILES ? 'eager' : 'lazy'"
            decoding="async"
          />
          <i
            v-if="tile.game.id === model.id"
            :class="$style.check"
            aria-hidden="true"
          >
            <BrickIcon
              name="check"
              class="size-3.5"
            />
          </i>
          <span
            v-else-if="tile.rank && tile.rank <= 3"
            class="text-body-strong-2xs"
            :class="$style.rank"
            aria-hidden="true"
          >
            {{ tile.rank }}
          </span>
          <span
            class="text-body-strong-2xs"
            :class="$style.rtp"
            :data-rarity="tile.rarity"
          >
            <i aria-hidden="true"></i>
            {{ tile.rtp }}
          </span>
        </span>
        <span class="truncate text-body-strong-xs">{{ tile.game.title }}</span>
      </button>
      <button
        type="button"
        :class="[$style.tile, $style.more]"
        aria-haspopup="dialog"
        :data-testid="`${props.testid}-more`"
        @click="open"
      >
        <span :class="$style.cover">
          <BrickIcon
            name="search"
            class="size-7"
          />
        </span>
        <span class="truncate text-body-strong-xs">{{ t('Find a game') }}</span>
      </button>
    </div>

    <dialog
      ref="dialogRef"
      :class="$style.dialog"
      :aria-label="t('Find a game')"
      :data-testid="`${props.testid}-dialog`"
      @click="onDialogClick"
      @close="query = ''"
    >
      <div :class="$style.sheet">
        <div :class="$style.dialogHead">
          <div class="flex min-w-0 flex-col gap-1">
            <strong class="text-title-lg">{{ t('Find a game') }}</strong>
            <span class="text-body-xs">
              {{ t('Any of %s catalogue games by name or provider', [formatNumber(meta.total)]) }}
            </span>
          </div>
          <button
            type="button"
            :class="$style.close"
            :aria-label="t('Close')"
            :data-testid="`${props.testid}-close`"
            @click="close"
          >
            <BrickIcon
              name="close"
              class="size-5"
            />
          </button>
        </div>
        <div :class="$style.bar">
          <LabSearchField
            ref="inputRef"
            v-model="query"
            :placeholder="t('Search %s games', [formatNumber(meta.total)])"
            :label="t('Find a game')"
            :testid="`${props.testid}-search`"
            @enter="pickFirst"
          />
          <button
            type="button"
            class="text-body-strong-sm"
            :class="$style.random"
            :data-busy="isRolling || undefined"
            :aria-label="t('Random game')"
            :data-testid="`${props.testid}-random`"
            @click="pickRandom"
          >
            <BrickIcon
              name="dice"
              class="size-5"
            />
            <span>{{ t('Random game') }}</span>
          </button>
        </div>

        <div
          :class="$style.results"
          role="listbox"
          :aria-label="t('Games')"
        >
          <template v-if="!needle">
            <span
              class="text-title-2xs"
              :class="$style.groupTitle"
            >
              {{ t('Well-known games') }}
            </span>
            <button
              v-for="game in suggestions"
              :key="game.id"
              type="button"
              role="option"
              :aria-selected="game.id === model.id"
              :class="$style.option"
              @click="select(game)"
            >
              <img
                :src="game.cover"
                :alt="game.title"
                aria-hidden="true"
                width="44"
                height="44"
                loading="lazy"
              />
              <span class="flex min-w-0 flex-col gap-0.5">
                <span class="truncate text-body-strong-sm">{{ game.title }}</span>
                <span class="truncate text-body-2xs">{{ labLabels.provider(getPrimary(game)) }}</span>
              </span>
              <span
                class="lab-chip"
                :class="$style.optionRtp"
              >
                RTP {{ formatPercent(getPrimary(game).rtp, 1) }}
              </span>
            </button>
          </template>
          <p
            v-else-if="catalog.state.value === 'error'"
            class="text-body-xs"
            :class="$style.note"
            role="alert"
          >
            {{ t('The catalogue did not load.') }}
          </p>
          <p
            v-else-if="catalog.state.value !== 'ready'"
            class="text-body-xs"
            :class="$style.note"
            role="status"
          >
            {{ t('Loading the catalogue…') }}
          </p>
          <p
            v-else-if="!matches.length"
            class="text-body-xs"
            :class="$style.note"
          >
            {{ t('No games match. Try another name or provider.') }}
          </p>
          <template v-else>
            <button
              v-for="game in shown"
              :key="game.id"
              type="button"
              role="option"
              :aria-selected="game.alias === model.id"
              :class="$style.option"
              @click="select(toPlayGame(game))"
            >
              <img
                :src="getGameCover(game)"
                :alt="game.title"
                aria-hidden="true"
                width="44"
                height="44"
                loading="lazy"
              />
              <span class="flex min-w-0 flex-col gap-0.5">
                <span class="truncate text-body-strong-sm">{{ game.title }}</span>
                <span class="truncate text-body-2xs">
                  {{ isFeatured(game) ? t('Recommended') : game.provider }}
                </span>
              </span>
              <span
                class="lab-chip"
                :class="$style.optionRtp"
              >
                RTP {{ formatPercent(getGameRtp(game), 1) }}
              </span>
            </button>
            <p
              v-if="matches.length > shown.length"
              class="text-body-2xs"
              :class="$style.note"
            >
              {{ t('%s more games match: type more of the name.', [formatNumber(matches.length - shown.length)]) }}
            </p>
          </template>
        </div>
      </div>
    </dialog>
  </div>
</template>

<script setup lang="ts">
  // Game picker of the lab tools: what people play right now as square tiles (data/popular.ts: Spinarium Originals
  // and PoggiPlay first, other providers only to fill a list), each with its RTP, the number a strategy depends on.
  // Four lists: the top, the highest RTP, short-round games, slots. The last tile opens the finder in a modal (a
  // bottom sheet on phones): the well-known games of the lab pages, a search over the whole catalogue and a random
  // game. Two rows of tiles at every width;
  // any game is played by its model (data/catalog.ts toPlayGame).
  import { type CatalogGame, getGameCover, getGameRtp, isFeatured, toPlayGame } from '@/data/catalog'
  import meta from '@/data/catalog-meta.json'
  import { getPrimary, LAB_GAME_IDS, LAB_GAMES, type LabGame } from '@/data/lab'
  import { getPopular, type PopularKind } from '@/data/popular'
  import { getRtpRarity, type Rarity } from '@/utils/rarity'
  import { getTileSrcset, TILE_COVER_SIZES } from '@/utils/tile-cover'

  interface Tile {
    game: LabGame
    /** Place in the list. */
    rank?: number
    /** RTP class, coloured like the game cards. */
    rarity: Rarity
    rtp: string
  }

  const props = withDefaults(defineProps<{ testid?: string }>(), { testid: 'game-select' })
  const model = defineModel<LabGame>({ required: true })

  const LIMIT = 30
  const ROLL_MS = 450
  /** Two rows of ten with the finder tile at the end. */
  const MAX_TILES = 19
  /** Games the narrowest grid (phones) shows before the finder tile; the covers past it load lazily. */
  const PHONE_TILES = 7
  const { t } = useLocale()
  const { formatNumber, formatPercent } = useMarket()
  const labLabels = useLabLabels()
  const catalog = useCatalog()
  const dialogRef = ref<HTMLDialogElement>()
  const inputRef = ref<{ focus: () => void }>()
  const isRolling = ref(false)
  const query = ref('')
  const kind = ref<PopularKind>('all')
  const needle = computed(() => query.value.trim().toLowerCase())

  const tabs: { icon: IconName; id: PopularKind; title: string }[] = [
    { icon: 'hot', id: 'all', title: t('Top now') },
    { icon: 'star', id: 'rtp', title: t('Highest RTP') },
    { icon: 'rocket', id: 'quick', title: t('Quick games') },
    { icon: 'coins-stack', id: 'slots', title: t('Slots') },
  ]
  const suggestions = LAB_GAME_IDS.map((id) => LAB_GAMES[id])

  function toTile(game: LabGame, rank?: number): Tile {
    const rtp = getPrimary(game).rtp
    return { game, rank, rarity: getRtpRarity(rtp * 100), rtp: formatPercent(rtp, 1) }
  }

  // A game opened from a link that the phone grid would hide moves to the front once, so it is in sight.
  const startId = model.value.id
  const lists = new Map<PopularKind, Tile[]>()
  function listOf(id: PopularKind): Tile[] {
    let list = lists.get(id)
    if (!list) {
      list = getPopular(MAX_TILES, id).map((game, index) => toTile(toPlayGame(game), index + 1))
      const start = list.findIndex((tile) => tile.game.id === startId)
      if (start >= PHONE_TILES) {
        list = [list[start] as Tile, ...list.toSpliced(start, 1)]
      }
      lists.set(id, list)
    }
    return list
  }

  /** The tiles of the chosen list, with the chosen game first when the list lacks it (the finder, a link). */
  const quick = computed((): Tile[] => {
    const list = listOf(kind.value)
    if (list.some((tile) => tile.game.id === model.value.id)) {
      return list
    }
    return [toTile(model.value), ...list]
  })

  const matches = computed((): CatalogGame[] => {
    if (!needle.value) {
      return []
    }
    return catalog.games.value
      .filter(
        (game) =>
          game.title.toLowerCase().includes(needle.value) || game.provider.toLowerCase().includes(needle.value),
      )
      .toSorted(
        (left, right) =>
          Number(isFeatured(right)) - Number(isFeatured(left)) || Number(right.popular) - Number(left.popular),
      )
  })
  const shown = computed(() => matches.value.slice(0, LIMIT))

  function close(): void {
    dialogRef.value?.close()
  }

  /** A click on the dimmed page around the sheet closes it. */
  function onDialogClick(event: MouseEvent): void {
    if (event.target === dialogRef.value) {
      close()
    }
  }

  async function open(): Promise<void> {
    dialogRef.value?.showModal()
    // A phone keyboard would cover half of the sheet, so the field is focused only where there is a pointer.
    if (window.matchMedia('(hover: hover)').matches) {
      await nextTick()
      inputRef.value?.focus()
    }
    await catalog.load()
  }

  function pickFirst(): void {
    const first = shown.value[0]
    if (first) {
      select(toPlayGame(first))
    }
  }

  /** Any game of the whole catalogue, chosen at random. */
  async function pickRandom(): Promise<void> {
    isRolling.value = true
    setTimeout(() => {
      isRolling.value = false
    }, ROLL_MS)
    await catalog.load()
    const games = catalog.games.value
    const game = games[Math.floor(Math.random() * games.length)]
    if (game) {
      select(toPlayGame(game))
    }
  }

  function select(game: LabGame): void {
    model.value = game
    close()
  }
</script>

<style module>
  .root {
    display: grid;
    gap: 12px;
    min-width: 0;
    container-type: inline-size;
  }

  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px 16px;
    min-width: 0;
  }

  /* The three lists: quiet pills, the chosen one is gold. */
  .tabs {
    display: flex;
    gap: 4px;
    min-width: 0;
    padding: 4px;
    border-radius: 14px;
    background: var(--lab-surface);

    button {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 36px;
      padding: 0 14px;
      border-radius: 10px;
      color: var(--lab-muted);
      white-space: nowrap;
      cursor: pointer;
      transition:
        background 0.15s ease,
        color 0.15s ease;

      &:hover {
        color: var(--lab-text);
      }

      &[aria-selected='true'] {
        background: var(--lab-accent-soft);
        color: var(--lab-accent);
      }
    }
  }

  .source {
    min-width: 0;
    overflow: hidden;
    color: var(--lab-faint);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* Square tiles: the cover is the button. Two full rows at every width (ten, eight or six in a row), four in a row
     on phones; the games past the second row give way to the finder tile. */
  .tiles {
    display: grid;
    grid-template-columns: repeat(10, minmax(0, 1fr));
    gap: 14px 12px;

    .tile:nth-child(n + 20):not(.more, [aria-checked='true']) {
      display: none;
    }

    @container (max-width: 919px) {
      grid-template-columns: repeat(8, minmax(0, 1fr));

      .tile:nth-child(n + 16):not(.more, [aria-checked='true']) {
        display: none;
      }
    }

    @container (max-width: 719px) {
      grid-template-columns: repeat(6, minmax(0, 1fr));

      .tile:nth-child(n + 12):not(.more, [aria-checked='true']) {
        display: none;
      }
    }

    @container (max-width: 479px) {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 10px;

      .tile:nth-child(n + 8):not(.more, [aria-checked='true']) {
        display: none;
      }
    }
  }

  @container (max-width: 719px) {
    .head {
      align-items: flex-start;
      flex-direction: column;
    }

    .tabs {
      max-width: 100%;
      overflow-x: auto;
      scrollbar-width: none;

      &::-webkit-scrollbar {
        display: none;
      }
    }

    .source {
      max-width: 100%;
    }
  }

  .tile {
    display: grid;
    justify-items: center;
    gap: 6px;
    min-width: 0;
    color: var(--lab-muted);
    cursor: pointer;

    > span:last-child {
      max-width: 100%;
    }

    &:hover {
      color: var(--lab-text);
    }

    &:hover .cover {
      transform: translateY(-3px);
    }

    &[aria-checked='true'] {
      color: var(--lab-accent);

      .cover {
        box-shadow:
          0 0 0 2px var(--lab-accent),
          0 14px 28px -14px var(--lab-accent);
      }
    }
  }

  .cover {
    position: relative;
    display: grid;
    width: 100%;
    aspect-ratio: 1;
    place-items: center;
    overflow: hidden;
    border-radius: 18px;
    background: var(--lab-surface-2);
    box-shadow: 0 10px 22px -16px rgba(0, 0, 0, 0.9);
    transition:
      transform 0.18s ease,
      box-shadow 0.18s ease;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    @media (max-width: 600px) {
      border-radius: 14px;
    }
  }

  .check,
  .rank {
    position: absolute;
    top: 6px;
    display: grid;
    width: 22px;
    height: 22px;
    place-items: center;
    border-radius: 8px;
    background: var(--lab-accent-fill);
    color: var(--lab-ink);
  }

  .check {
    right: 6px;
    border-radius: 999px;
  }

  .rank {
    left: 6px;
  }

  /* The RTP of the game with a dot in the colour of its class. */
  .rtp {
    position: absolute;
    bottom: 6px;
    left: 6px;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 2px 7px 2px 6px;
    border-radius: 999px;
    background: rgba(6, 9, 18, 0.82);
    color: #ffffff;
    font-variant-numeric: tabular-nums;
    backdrop-filter: blur(6px);

    i {
      width: 6px;
      height: 6px;
      border-radius: 999px;
      background: var(--rarity);
      box-shadow: 0 0 6px var(--rarity);
    }
  }

  .more {
    color: var(--lab-accent);

    .cover {
      border: 1px dashed var(--lab-accent-line);
      background: var(--lab-accent-soft);
      box-shadow: none;
      color: var(--lab-accent);
    }

    &[aria-expanded='true'] {
      color: var(--lab-accent);
    }
  }

  /* The finder: a modal with the search, a random game and the list; a bottom sheet on phones. */
  .dialog {
    overflow: hidden;
    width: min(640px, calc(100vw - 32px));
    height: min(680px, calc(100dvh - 64px));
    margin: auto;
    padding: 0;
    border-radius: var(--lab-radius-lg);
    background: var(--lab-surface);
    box-shadow:
      0 0 0 1px var(--lab-line-soft),
      0 40px 80px -30px rgba(0, 0, 0, 0.9);
    color: var(--lab-text);

    &::backdrop {
      background: rgba(4, 6, 12, 0.76);
      backdrop-filter: blur(6px);
    }

    &[open] {
      animation: finderIn 0.2s ease-out;
    }

    @media (max-width: 600px) {
      width: 100vw;
      max-width: 100vw;
      height: 88dvh;
      max-height: 88dvh;
      margin: auto 0 0;
      border-radius: var(--lab-radius-lg) var(--lab-radius-lg) 0 0;
    }
  }

  .sheet {
    display: grid;
    grid-template-rows: auto auto minmax(0, 1fr);
    gap: 14px;
    height: 100%;
    padding: 20px;

    @media (max-width: 600px) {
      gap: 12px;
      padding: 16px 12px 0;
    }
  }

  .dialogHead {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;

    span {
      color: var(--lab-muted);
    }
  }

  .close {
    display: grid;
    flex: none;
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

  @keyframes finderIn {
    from {
      opacity: 0;
      transform: translateY(12px);
    }
  }

  .bar {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 8px;

    @media (max-width: 600px) {
      grid-template-columns: minmax(0, 1fr) 52px;
    }
  }

  .random {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 52px;
    padding: 0 18px;
    border-radius: 14px;
    background: var(--lab-raised);
    color: var(--lab-text);
    cursor: pointer;
    transition: background 0.15s ease;

    svg {
      color: var(--lab-accent);
    }

    &:hover {
      background: var(--lab-high);
    }

    &[data-busy] svg {
      animation: roll 0.45s ease-out;
    }

    @media (max-width: 600px) {
      padding: 0;

      span {
        display: none;
      }
    }
  }

  @keyframes roll {
    50% {
      transform: rotate(200deg) scale(1.2);
    }

    100% {
      transform: rotate(360deg);
    }
  }

  .results {
    display: grid;
    align-content: start;
    overflow-y: auto;
    margin-inline: -8px;
    padding: 0 8px 12px;
    overscroll-behavior: contain;
  }

  .groupTitle {
    padding: 8px 10px 4px;
    color: var(--lab-faint);
    text-transform: uppercase;
  }

  .option {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    min-height: 60px;
    padding: 8px 10px;
    border-radius: 14px;
    color: var(--lab-text);
    text-align: left;
    cursor: pointer;

    img {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      object-fit: cover;
    }

    > span span:last-child {
      color: var(--lab-faint);
    }

    &:hover,
    &:focus-visible {
      background: var(--lab-raised);
    }

    &[aria-selected='true'] {
      background: var(--lab-accent-soft);
    }
  }

  .optionRtp {
    font-variant-numeric: tabular-nums;
  }

  .note {
    padding: 10px;
    color: var(--lab-muted);
  }

  @media (prefers-reduced-motion: reduce) {
    .dialog[open],
    .random[data-busy] svg {
      animation: none;
    }
  }
</style>
