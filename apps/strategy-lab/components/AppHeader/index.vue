<template>
  <header :class="$style.header">
    <div :class="$style.inner">
      <NuxtLink
        :to="localePath('/')"
        :aria-label="SITE_NAME"
        data-testid="app-header-logo"
      >
        <LabAppLogo />
      </NuxtLink>
      <nav
        :class="$style.nav"
        :aria-label="t('Main navigation')"
      >
        <NuxtLink
          v-for="item in nav"
          :key="item.path"
          :to="localePath(item.path)"
          class="text-body-strong-sm"
          :class="isActive(item.path) && $style.active"
        >
          <BrickIcon
            :name="item.icon"
            class="size-4"
          />
          {{ item.title }}
          <LabNewBadge v-if="item.isNew" />
        </NuxtLink>
      </nav>
      <div class="ml-auto flex shrink-0 items-center gap-2">
        <LabCurrencySwitcher />
        <LabLocaleSwitcher />
        <NuxtLink
          :to="localePath('/compare')"
          :class="$style.compare"
          :aria-label="t('Comparison: %s games', [compare.games.value.length])"
          :title="t('Comparison')"
          data-testid="header-compare"
        >
          <BrickIcon
            name="scale"
            class="size-5"
          />
          <span
            v-if="compare.games.value.length"
            :key="compare.games.value.length"
            class="text-body-strong-2xs"
          >
            {{ compare.games.value.length }}
          </span>
        </NuxtLink>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
  import { SITE_NAME } from '@/data/site'

  const { localePath, t } = useLocale()
  const route = useRoute()
  const compare = useCompare()
  const nav: { icon: IconName; isNew?: boolean; path: string; title: string }[] = [
    { icon: 'gamepad', path: '/games', title: t('Games') },
    { icon: 'brain', isNew: true, path: '/ai-predictor', title: t('AI predictor') },
    { icon: 'layers', path: '/strategies', title: t('Strategies') },
    { icon: 'calculator', path: '/wagering-calculator', title: t('Wagering') },
  ]

  function isActive(path: string): boolean {
    const localized = localePath(path)
    return route.path === localized || route.path.startsWith(`${localized}/`)
  }
</script>

<style module>
  .header {
    position: sticky;
    top: 0;
    z-index: var(--z-header);
    border-bottom: 1px solid var(--lab-line-soft);
    background: color-mix(in srgb, var(--lab-base) 84%, transparent);
    backdrop-filter: blur(16px) saturate(140%);
  }

  .inner {
    display: flex;
    align-items: center;
    gap: 20px;
    max-width: var(--lab-shell);
    min-height: 68px;
    margin-inline: auto;
    padding-inline: var(--lab-gutter);

    @media (max-width: 600px) {
      gap: 8px;
      min-height: 56px;
      padding-inline: 12px;
    }
  }

  .nav {
    display: flex;
    align-items: stretch;
    align-self: stretch;
    gap: 4px;
    min-width: 0;

    > a {
      position: relative;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 0 12px;
      color: var(--lab-muted);
      white-space: nowrap;
      transition: color 0.15s ease;

      svg {
        transition: color 0.15s ease;
      }
    }

    > a:hover {
      color: var(--lab-text);
    }

    @media (max-width: 1024px) {
      display: none;
    }
  }

  /* The open section: white text, a gold icon and a gold line on the edge of the header. */
  .active {
    color: var(--lab-text) !important;

    svg {
      color: var(--lab-accent);
    }

    &::after {
      position: absolute;
      inset: auto 12px -1px;
      height: 2px;
      border-radius: 2px 2px 0 0;
      background: var(--lab-accent);
      content: '';
    }
  }

  .compare {
    position: relative;
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: var(--lab-raised);
    color: var(--lab-text);
    transition: background 0.15s ease;

    &:hover {
      background: var(--lab-high);
    }

    span {
      position: absolute;
      top: -6px;
      right: -6px;
      display: grid;
      place-items: center;
      min-width: 20px;
      height: 20px;
      padding: 0 5px;
      border-radius: 999px;
      background: var(--lab-accent-fill);
      color: var(--lab-ink);
      animation: bump 0.3s ease;
    }
  }

  @keyframes bump {
    40% {
      transform: scale(1.3);
    }
  }
</style>
