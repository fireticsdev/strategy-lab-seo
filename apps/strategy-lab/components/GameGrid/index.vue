<template>
  <ul
    :class="$style.grid"
    data-testid="game-grid"
  >
    <li
      v-for="card in cards"
      :key="card.id"
      :class="$style.card"
    >
      <NuxtLink
        :to="localePath(`/${card.id}`)"
        :class="$style.main"
        :data-testid="`game-card-${card.id}`"
      >
        <img
          :src="card.cover"
          :alt="card.title"
          aria-hidden="true"
          width="72"
          height="72"
          loading="lazy"
        />
        <span class="flex min-w-0 flex-col gap-1">
          <strong class="text-title-md">{{ card.title }}</strong>
          <span class="text-body-xs">{{ mechanic(card.id) }}</span>
        </span>
      </NuxtLink>
      <div
        class="text-body-2xs"
        :class="$style.rtp"
      >
        <span :class="$style.own">{{ t('Recommended %s', [formatPercent(card.own, 0)]) }}</span>
        <span>{{ t('others %s', [card.others]) }}</span>
      </div>
    </li>
  </ul>
</template>

<script setup lang="ts">
  // The eight games of the lab. Each card shows the return of the Spinarium version next to the range of the
  // market versions the analysis compares (data/lab.ts), so the difference is a stated RTP, not a claim.
  import { getOwnVersion, LAB_GAME_IDS, LAB_GAMES, type LabGameId } from '@/data/lab'

  const { localePath, t } = useLocale()
  const { formatNumber, formatPercent } = useMarket()

  const cards = computed(() =>
    LAB_GAME_IDS.map((id) => {
      const game = LAB_GAMES[id]
      const market = game.versions.filter((version) => !version.own).map((version) => version.rtp)
      const low = Math.min(...market)
      const high = Math.max(...market)

      return {
        cover: game.cover,
        id,
        others: low === high ? formatPercent(low, 0) : `${formatNumber(low * 100, 0)}–${formatPercent(high, 0)}`,
        own: getOwnVersion(game)?.rtp ?? 0,
        title: game.title,
      }
    }),
  )

  function mechanic(id: LabGameId): string {
    switch (id) {
      case 'aviator':
        return t('Cash out before the plane flies away')
      case 'chicken-road':
        return t('Step by step, cash out before a trap')
      case 'crash':
        return t('Cash out before the curve crashes')
      case 'dice':
        return t('Pick a chance, roll under it')
      case 'limbo':
        return t('Set a target, the round lands above or below')
      case 'mines':
        return t('Open safe tiles, avoid the mines')
      case 'plinko':
        return t('The ball bounces down to a multiplier')
      case 'roulette':
        return t('Red, a dozen or one number')
      // no default
    }
  }
</script>

<style module>
  .grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;

    @media (max-width: 1024px) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    @media (max-width: 600px) {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .card {
    display: grid;
    align-content: start;
    gap: 12px;
    padding: 14px;
    border: 1px solid var(--lab-line-soft);
    border-radius: 20px;
    background: var(--lab-glass), var(--lab-surface);
    transition:
      border-color 0.2s ease,
      transform 0.2s ease;

    &:hover {
      border-color: var(--lab-line);
      transform: translateY(-2px);
    }
  }

  .main {
    display: flex;
    align-items: center;
    gap: 12px;

    img {
      flex: none;
      width: 72px;
      height: 72px;
      border-radius: 16px;
      object-fit: cover;
    }

    strong {
      color: var(--lab-text);
    }

    span span {
      color: var(--lab-muted);
    }
  }

  .rtp {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;

    span {
      padding: 3px 8px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.05);
      color: var(--lab-muted);
      font-variant-numeric: tabular-nums;
    }
  }

  .own {
    background: color-mix(in srgb, var(--lab-gain) 18%, transparent) !important;
    color: var(--lab-gain) !important;
  }
</style>
