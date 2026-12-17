<template>
  <Transition
    :enterFromClass="$style.hidden"
    :leaveToClass="$style.hidden"
  >
    <NuxtLink
      v-if="visible"
      :to="localePath('/compare')"
      :class="$style.dock"
      :data-low="dockHidden || undefined"
      data-testid="compare-dock"
    >
      <span class="flex -space-x-2">
        <img
          v-for="game in compare.games.value.slice(0, 3)"
          :key="game.alias"
          :src="getGameCover(game)"
          :alt="game.title"
          width="32"
          height="32"
          :class="$style.thumb"
        />
      </span>
      <span class="text-body-strong-sm">{{ t('Comparison') }}</span>
      <span
        :key="compare.games.value.length"
        class="text-title-xs"
        :class="$style.count"
      >
        {{ compare.games.value.length }}
      </span>
      <BrickIcon
        name="arrow-right"
        class="size-4"
      />
    </NuxtLink>
  </Transition>
</template>

<script setup lang="ts">
  // The floating link to /compare while the comparison list has games, on every page but the comparison itself.
  // On phones it rides above the dock, clear of the AI coin, and drops into the dock's place when the dock slides
  // away on scroll.
  import { getGameCover } from '@/data/catalog'

  const { localePath, t } = useLocale()
  const compare = useCompare()
  const route = useRoute()
  const dockHidden = useMobileDockHidden()
  const visible = computed(() => compare.games.value.length > 0 && !route.path.endsWith('/compare'))
</script>

<style module>
  .dock {
    position: fixed;
    right: 24px;
    bottom: 24px;
    z-index: 40;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 14px 8px 10px;
    border: 1px solid rgba(255, 255, 255, 0.16);
    border-radius: 999px;
    background: var(--lab-glass), rgba(18, 20, 30, 0.9);
    color: var(--lab-text);
    box-shadow:
      var(--lab-glass-edge),
      0 24px 50px -20px rgba(0, 0, 0, 0.9);
    backdrop-filter: var(--lab-glass-blur);
    transition:
      opacity 0.2s ease,
      transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);

    &:hover {
      border-color: color-mix(in srgb, var(--lab-accent) 60%, transparent);
    }

    /* Above the dock (10px gap + 64px dock + the coin lifted 16px over it) with room to spare. */
    @media (max-width: 1024px) {
      right: 12px;
      bottom: calc(100px + env(safe-area-inset-bottom));
    }
  }

  /* The dock is away: the pill takes its place at the bottom edge. */
  .dock[data-low] {
    @media (max-width: 1024px) {
      transform: translateY(90px);
    }
  }

  .hidden {
    opacity: 0;
    transform: translateY(12px);
  }

  .thumb {
    width: 32px;
    height: 32px;
    border: 2px solid var(--lab-base);
    border-radius: 10px;
    object-fit: cover;
  }

  .count {
    display: grid;
    place-items: center;
    min-width: 26px;
    height: 26px;
    padding: 0 6px;
    border-radius: 999px;
    background: var(--lab-accent-fill);
    color: var(--lab-ink);
    animation: bump 0.3s ease;
  }

  @keyframes bump {
    40% {
      transform: scale(1.25);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .count {
      animation: none;
    }
  }
</style>
