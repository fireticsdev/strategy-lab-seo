<template>
  <div
    :class="$style.root"
    :data-testid="props.testid"
  >
    <ul
      ref="trackRef"
      :class="$style.track"
    >
      <li
        v-for="(game, index) in props.games"
        :key="game.alias"
        :class="$style.slide"
        :data-ranked="props.ranked ? (index > 8 ? 'wide' : 'single') : undefined"
      >
        <span
          v-if="props.ranked"
          :class="$style.place"
          aria-hidden="true"
        >
          {{ index + 1 }}
        </span>
        <LabGameCard
          :game="game"
          :hideProvider="props.hideProvider"
        />
      </li>
    </ul>
    <button
      type="button"
      :class="[$style.arrow, $style.prev]"
      :aria-label="t('Previous games')"
      @click="scroll(-1)"
    >
      <BrickIcon
        name="arrow-left"
        class="size-5"
      />
    </button>
    <button
      type="button"
      :class="[$style.arrow, $style.next]"
      :aria-label="t('Next games')"
      @click="scroll(1)"
    >
      <BrickIcon
        name="arrow-right"
        class="size-5"
      />
    </button>
  </div>
</template>

<script setup lang="ts">
  // A scrolling row of game cards; the section around it links to the full list. `ranked` is a top list: every
  // card stands behind its place, a large outlined numeral.
  import type { CatalogGame } from '@/data/catalog'

  const props = defineProps<{ games: CatalogGame[]; hideProvider?: boolean; ranked?: boolean; testid: string }>()
  const { t } = useLocale()
  const trackRef = ref<HTMLElement>()

  function scroll(direction: -1 | 1): void {
    const track = trackRef.value
    if (track) {
      track.scrollBy({ behavior: 'smooth', left: direction * track.clientWidth * 0.8 })
    }
  }
</script>

<style module>
  .root {
    position: relative;
  }

  .track {
    display: flex;
    gap: 14px;
    overflow-x: auto;
    margin: -8px -4px;
    padding: 8px 4px 12px;
    scroll-snap-type: x mandatory;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }

    @media (max-width: 600px) {
      gap: 10px;
    }
  }

  .slide {
    position: relative;
    flex: none;
    width: 172px;
    scroll-snap-align: start;

    @media (max-width: 600px) {
      width: 140px;
    }
  }

  /* A top list: the card moves right and its place, a large gold numeral fading down, stands half behind it. */
  .slide[data-ranked] {
    width: 236px;
    padding-left: 64px;

    &[data-ranked='wide'] {
      width: 292px;
      padding-left: 120px;
    }

    @media (max-width: 600px) {
      width: 190px;
      padding-left: 50px;

      &[data-ranked='wide'] {
        width: 234px;
        padding-left: 94px;
      }
    }
  }

  .place {
    position: absolute;
    top: 44px;
    left: 0;
    background: linear-gradient(180deg, var(--lab-accent) 18%, transparent 92%);
    background-clip: text;
    color: transparent;
    font-size: 148px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    line-height: 1;
    letter-spacing: -0.06em;
    pointer-events: none;
    -webkit-text-fill-color: transparent;

    @media (max-width: 600px) {
      top: 42px;
      font-size: 116px;
    }
  }

  .arrow {
    position: absolute;
    top: 66px;
    z-index: 3;
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 999px;
    background: var(--lab-surface-2);
    color: var(--lab-text);
    box-shadow:
      0 0 0 1px var(--lab-line),
      0 12px 24px -12px rgba(0, 0, 0, 0.9);
    cursor: pointer;
    transition:
      background 0.15s ease,
      color 0.15s ease;

    &:hover {
      background: var(--lab-accent);
      color: var(--lab-ink);
    }

    @media (hover: none), (max-width: 600px) {
      display: none;
    }
  }

  .prev {
    left: -14px;
  }

  .next {
    right: -14px;
  }
</style>
