<template>
  <div :class="$style.item">
    <button
      type="button"
      :class="$style.card"
      :data-rarity="rarity"
      :data-testid="`catalog-card-${props.game.alias}`"
      @click="sheet.open(props.game)"
    >
      <span :class="$style.cover">
        <LabGameArt
          v-if="props.game.original"
          :slug="props.game.alias"
          :priority="props.priority"
        />
        <LabGameCover
          v-else
          :id="props.game.id"
          :title="props.game.title"
          :image="getGameCover(props.game)"
          :category="props.game.category"
          :priority="props.priority"
        />
        <span
          v-if="flag"
          :class="$style.flag"
        >
          {{ flag }}
        </span>
        <span
          v-if="props.game.rtp !== null"
          :class="$style.rtp"
        >
          {{ rarity === 'gold' ? '★ ' : '' }}RTP {{ formatPercent(props.game.rtp / 100, 1) }}
        </span>
        <span
          :class="$style.hover"
          aria-hidden="true"
        >
          <BrickIcon
            name="sparkles"
            class="size-4"
          />
          {{ t('Strategy, test, compare') }}
        </span>
      </span>
      <span :class="$style.info">
        <span :class="$style.title">{{ props.game.title }}</span>
        <span class="truncate text-body-2xs text-plain-750">
          {{ byline }}
        </span>
      </span>
    </button>
    <button
      type="button"
      :class="[$style.compare, inCompare && $style.compareOn]"
      :aria-pressed="inCompare"
      :aria-label="inCompare ? t('Remove from comparison') : t('Add to comparison')"
      :title="inCompare ? t('Remove from comparison') : t('Add to comparison')"
      :disabled="!inCompare && compare.isFull.value"
      :data-testid="`catalog-card-compare-${props.game.alias}`"
      @click="compare.toggle(props.game)"
    >
      <BrickIcon
        :name="inCompare ? 'check' : 'scale'"
        class="size-4"
      />
    </button>
  </div>
</template>

<script setup lang="ts">
  // A game tile of the catalogue and the home rails: the tile opens the game sheet (play, AI strategy, test a
  // tactic, compare); the corner button adds the game to the comparison list. With `hideProvider` (home page) the
  // line under the title names the kind of game instead of its provider.
  import { type CatalogGame, getGameCover, isFeatured } from '@/data/catalog'
  import { labGameFor } from '@/utils/game-route'
  import { getRtpRarity } from '@/utils/rarity'

  // `priority`: the cover is in the first screen (eager) or is its largest image (high), see LabGameArt.
  const props = defineProps<{ game: CatalogGame; hideProvider?: boolean; priority?: 'eager' | 'high' }>()
  const { t } = useLocale()
  const { formatPercent } = useMarket()
  const sheet = useGameSheet()
  const compare = useCompare()
  const inCompare = computed(() => compare.has(props.game))
  const byline = computed(() => {
    if (!props.hideProvider && !isFeatured(props.game)) {
      return props.game.provider
    }
    if (props.game.category === 'slots') {
      return t('Slot')
    }
    switch (labGameFor(props.game)) {
      case 'aviator':
      case 'crash':
      case 'limbo':
        return t('Crash game')
      case 'chicken-road':
        return t('Tower game')
      case 'dice':
        return t('Dice')
      case 'mines':
        return t('Mines')
      case 'plinko':
        return t('Plinko')
      case 'roulette':
        return t('Roulette')
      default:
        return t('Instant game')
    }
  })
  const rarity = computed(() => getRtpRarity(props.game.rtp))
  const flag = computed(() => {
    if (props.game.original) {
      return t('Recommended')
    }
    if (props.game.isNew) {
      return t('New')
    }
    return props.game.popular ? t('Popular') : ''
  })
</script>

<style module>
  .item {
    position: relative;

    &:hover .compare {
      opacity: 1;
    }
  }

  .card {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: 100%;
    cursor: pointer;
  }

  .cover {
    position: relative;
    display: block;
    overflow: hidden;
    aspect-ratio: 1;
    border-radius: 18px;
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.08),
      0 16px 32px -20px rgba(0, 0, 0, 0.9);
    transition:
      transform 0.2s ease,
      box-shadow 0.2s ease;

    /* Rarity glow rising from the bottom edge, and the bright rarity line itself. */
    &::before {
      position: absolute;
      z-index: 1;
      inset: auto 0 0;
      height: 46%;
      background: linear-gradient(0deg, color-mix(in srgb, var(--rarity) 38%, transparent), transparent);
      content: '';
      opacity: 0.85;
      pointer-events: none;
      transition: opacity 0.2s ease;
    }

    &::after {
      position: absolute;
      z-index: 1;
      inset: auto 0 0;
      height: 3px;
      background: var(--rarity);
      box-shadow: 0 0 16px 3px color-mix(in srgb, var(--rarity) 75%, transparent);
      content: '';
    }
  }

  .card:hover .cover,
  .card:focus-visible .cover {
    box-shadow:
      inset 0 0 0 1px color-mix(in srgb, var(--rarity) 55%, transparent),
      0 22px 44px -16px color-mix(in srgb, var(--rarity) 70%, transparent);
    transform: translateY(-4px);

    &::before {
      opacity: 1;
    }
  }

  .flag {
    position: absolute;
    z-index: 2;
    top: 8px;
    left: 8px;
    padding: 2px 8px;
    border-radius: 999px;
    background: rgba(0, 0, 0, 0.5);
    color: var(--lab-text);
    font-size: 10px;
    backdrop-filter: blur(12px) saturate(160%);
    font-weight: 800;
    letter-spacing: 0.02em;
    text-transform: uppercase;
  }

  .rtp {
    position: absolute;
    z-index: 2;
    bottom: 10px;
    left: 8px;
    padding: 2px 8px;
    border: 1px solid color-mix(in srgb, var(--rarity) 50%, transparent);
    border-radius: 999px;
    background: rgba(8, 9, 16, 0.6);
    color: var(--rarity);
    font-size: 11px;
    font-weight: 800;
    backdrop-filter: blur(8px);
  }

  .hover {
    position: absolute;
    z-index: 2;
    inset: auto 0 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 28px 8px 10px;
    background: linear-gradient(180deg, transparent, rgba(8, 9, 16, 0.92));
    color: #ffffff;
    font-size: 12px;
    font-weight: 800;
    opacity: 0;
    transition: opacity 0.2s ease;
  }

  .card:hover .hover,
  .card:focus-visible .hover {
    opacity: 1;
  }

  .info {
    display: flex;
    flex-direction: column;
    gap: 1px;
    padding: 0 4px;
    text-align: left;
  }

  .title {
    overflow: hidden;
    color: var(--lab-text);
    font-size: 14px;
    font-weight: 700;
    line-height: 18px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .compare {
    position: absolute;
    top: 8px;
    right: 8px;
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border: 1px solid rgba(255, 255, 255, 0.25);
    border-radius: 10px;
    background: rgba(8, 9, 16, 0.55);
    color: #ffffff;
    cursor: pointer;
    opacity: 0;
    backdrop-filter: blur(8px);
    transition: opacity 0.15s;

    &:focus-visible {
      opacity: 1;
    }

    &:disabled {
      cursor: not-allowed;
    }

    @media (hover: none) {
      opacity: 1;
    }
  }

  .compareOn {
    border-color: transparent;
    background: var(--lab-accent-fill);
    color: var(--lab-ink);
    opacity: 1;
  }

  @media (prefers-reduced-motion: reduce) {
    .cover {
      transition: none;
    }
  }
</style>
