<template>
  <section
    class="flex flex-col gap-5"
    data-testid="catalog-browser"
  >
    <div class="flex flex-col gap-3">
      <LabSearchField
        v-model="query"
        size="lg"
        :placeholder="t('Game or provider')"
        testid="catalog-search"
      />
      <div
        :class="$style.chips"
        role="radiogroup"
        :aria-label="t('Category')"
      >
        <button
          v-for="item in categories"
          :key="item.id"
          type="button"
          role="radio"
          :aria-checked="category === item.id"
          :class="[$style.chip, category === item.id && $style.chipOn]"
          :data-testid="`catalog-category-${item.id}`"
          @click="category = item.id"
        >
          {{ item.label }}
          <span>{{ formatNumber(item.count) }}</span>
        </button>
      </div>
      <div :class="$style.filters">
        <LabChoiceChips
          v-model="sort"
          :class="$style.sorts"
          :options="sorts"
          testid="catalog-sort"
        />
        <LabSwitch
          v-model="demoOnly"
          :label="t('Demo available')"
          testid="catalog-demo"
        />
      </div>
    </div>

    <p
      v-if="state === 'error'"
      :class="$style.state"
      role="alert"
    >
      {{ t('The catalogue did not load.') }}
      <button
        type="button"
        class="underline"
        @click="catalog.load()"
      >
        {{ t('Try again') }}
      </button>
    </p>
    <p
      v-else-if="state === 'ready' && !filtered.length"
      :class="$style.state"
      role="status"
    >
      {{ t('No games match. Try another name or category.') }}
    </p>

    <!-- A new list per category: cards shared by two categories would slide to their new place (layout shift). -->
    <ul
      v-else
      :key="category"
      :class="$style.grid"
      :aria-busy="state !== 'ready'"
    >
      <template v-if="state !== 'ready' && !isPreview">
        <li
          v-for="index in 12"
          :key="index"
          :class="$style.skeleton"
        ></li>
      </template>
      <li
        v-for="(game, index) in visible"
        v-else
        :key="game.id"
      >
        <!-- The first row is the first screen of /games: its covers load at once, the first one is the LCP. -->
        <LabGameCard
          :game="game"
          :priority="index === 0 ? 'high' : index < FIRST_SCREEN ? 'eager' : undefined"
        />
      </li>
    </ul>

    <button
      v-if="state === 'ready' && filtered.length > visible.length"
      type="button"
      :class="$style.more"
      @click="limit += PAGE"
    >
      {{ t('Show more · %s left', [formatNumber(filtered.length - visible.length)]) }}
    </button>
  </section>
</template>

<script setup lang="ts">
  import { FEATURED_GAMES, FEATURED_PROVIDER, isFeatured, ORIGINALS, POGGIPLAY } from '@/data/catalog'
  // The whole Spinarium catalogue: search, categories (Spinarium Originals and PoggiPlay first), sort. A card opens
  // the game sheet; the corner button adds it to the comparison. `/games?category=…&sort=…&q=…` sets the filters
  // (the home page "View all" links) and `/games?game=<catalogue id>` opens that game's sheet. Until the catalogue
  // loads the list shows the bundled recommended games, which lead it anyway: they are in the HTML of the page.
  import meta from '@/data/catalog-meta.json'

  type Sort = 'az' | 'new' | 'popular' | 'rtp'

  const PAGE = 48
  /** Cards in the first screen: a row on desktop, three rows on phones. */
  const FIRST_SCREEN = 6
  /** Recommended games shown before the catalogue loads. */
  const PREVIEW = 24
  /** Categories the bundled games cover in full: no other game comes before them there. */
  const PREVIEW_CATEGORIES = ['all', 'original', 'poggiplay']
  const FEATURED_RANK = new Map(FEATURED_GAMES.map((game, index) => [game.alias, index]))
  const SORTS: Sort[] = ['popular', 'rtp', 'new', 'az']
  const { t } = useLocale()
  const route = useRoute()
  const catalog = useCatalog()
  const sheet = useGameSheet()
  const { formatNumber } = useMarket()

  const state = computed(() => catalog.state.value)
  const query = ref('')
  const category = ref('all')
  const sort = ref<Sort>('popular')
  const demoOnly = ref(false)
  const limit = ref(PAGE)

  const categories = computed(() => [
    { count: meta.total, id: 'all', label: t('All') },
    { count: ORIGINALS.length, id: 'original', label: t('Recommended games') },
    { count: POGGIPLAY.length, id: 'poggiplay', label: t('Lab picks') },
    ...(
      [
        ['slots', t('Slots')],
        ['crash', t('Crash')],
        ['roulette', t('Roulette')],
        ['cards', t('Cards')],
        ['casual', t('Casual')],
        ['lottery', t('Lottery')],
        ['live_casino', t('Live')],
        ['poker', t('Poker')],
        ['craps', t('Dice games')],
      ] as const
    )
      .map(([id, label]) => ({ count: meta.counts[id as keyof typeof meta.counts] ?? 0, id, label }))
      .filter((item) => item.count > 0),
  ])
  const sorts = computed((): { label: string; value: Sort }[] => [
    { label: t('Popular'), value: 'popular' },
    { label: t('By RTP'), value: 'rtp' },
    { label: t('New'), value: 'new' },
    { label: 'A–Z', value: 'az' },
  ])

  const isPreview = computed(
    () =>
      state.value !== 'ready' &&
      sort.value === 'popular' &&
      !query.value.trim() &&
      PREVIEW_CATEGORIES.includes(category.value),
  )
  const filtered = computed(() => {
    const needle = query.value.trim().toLowerCase()
    const source = isPreview.value ? FEATURED_GAMES : catalog.games.value
    const list = source.filter(
      (game) =>
        inCategory(game.category, game.provider) &&
        (!demoOnly.value || game.demo) &&
        (!needle || game.title.toLowerCase().includes(needle) || game.provider.toLowerCase().includes(needle)),
    )
    switch (sort.value) {
      case 'az':
        return list.toSorted((left, right) => left.title.localeCompare(right.title))
      case 'new':
        return list.toSorted((left, right) => Number(right.isNew) - Number(left.isNew) || right.id - left.id)
      case 'popular':
        return list.toSorted(
          (left, right) =>
            Number(isFeatured(right)) - Number(isFeatured(left)) ||
            Number(right.original) - Number(left.original) ||
            Number(right.popular) - Number(left.popular) ||
            // The catalogue file lists the recommended games in another order: keep the one already on the page.
            (FEATURED_RANK.get(left.alias) ?? 0) - (FEATURED_RANK.get(right.alias) ?? 0),
        )
      case 'rtp':
        return list.toSorted((left, right) => (right.rtp ?? 0) - (left.rtp ?? 0))
      // no default
    }
  })
  const visible = computed(() => filtered.value.slice(0, isPreview.value ? PREVIEW : limit.value))

  watch([query, category, sort, demoOnly], () => {
    limit.value = PAGE
  })

  function applyQuery(): void {
    const wanted = typeof route.query.category === 'string' ? route.query.category : ''
    if (categories.value.some((item) => item.id === wanted)) {
      category.value = wanted
    }
    const order = typeof route.query.sort === 'string' ? route.query.sort : ''
    sort.value = SORTS.find((item) => item === order) ?? sort.value
    if (typeof route.query.q === 'string') {
      query.value = route.query.q
    }
    const id = Number(route.query.game)
    const game = id ? catalog.games.value.find((item) => item.id === id) : undefined
    if (game) {
      sheet.open(game)
    }
  }

  function inCategory(gameCategory: string, provider: string): boolean {
    switch (category.value) {
      case 'all':
        return true
      case 'poggiplay':
        return provider === FEATURED_PROVIDER
      default:
        return gameCategory === category.value
    }
  }

  onMounted(async () => {
    // Before the load, so the list of another category never shows; after it, so `?game=` finds its game.
    applyQuery()
    await catalog.load()
    applyQuery()
  })

  watch(() => route.query, applyQuery)
</script>

<style module>
  .chips {
    display: flex;
    gap: 8px;
    overflow-x: auto;
    padding-bottom: 4px;
    scrollbar-width: none;
  }

  .chip {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 0 14px;
    border: 1px solid var(--lab-line);
    border-radius: 999px;
    background: var(--lab-glass), var(--lab-surface);
    color: var(--lab-text);
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;

    span {
      color: var(--lab-faint);
      font-weight: 600;
    }
  }

  .chipOn {
    border-color: transparent;
    background: var(--lab-accent-fill);
    color: var(--lab-ink);

    span {
      color: color-mix(in srgb, var(--lab-ink) 70%, transparent);
    }
  }

  /* The sort as one segmented control and the demo switch: one line on desktop, the sort full width on a phone. */
  .filters {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 16px;
  }

  .sorts {
    flex: 0 1 460px;

    @media (max-width: 600px) {
      flex-basis: 100%;
    }
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
    gap: 14px;

    @media (max-width: 600px) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }
  }

  .skeleton {
    aspect-ratio: 3 / 4.1;
    border-radius: 20px;
    background: linear-gradient(90deg, var(--lab-raised), rgba(255, 255, 255, 0.1), var(--lab-raised)) 0 0 / 200%
      100%;
    animation: shimmer 1.4s linear infinite;
  }

  @keyframes shimmer {
    to {
      background-position: -200% 0;
    }
  }

  .state {
    padding: 24px;
    border: 1px dashed var(--lab-line);
    border-radius: 14px;
    color: var(--lab-muted);
    text-align: center;
  }

  .more {
    align-self: center;
    min-height: 48px;
    padding: 0 24px;
    border: 1px solid var(--lab-line);
    border-radius: 14px;
    background: var(--lab-glass), var(--lab-surface);
    color: var(--lab-text);
    font-weight: 700;
    cursor: pointer;
  }
</style>
