<template>
  <Transition
    enterActiveClass="transition duration-200 ease-out"
    enterFromClass="opacity-0"
    leaveActiveClass="transition duration-150 ease-in"
    leaveToClass="opacity-0"
  >
    <div
      v-if="moreOpen"
      :class="$style.sheet"
      data-scroll-lock
      data-testid="mobile-more"
    >
      <button
        type="button"
        :class="$style.backdrop"
        :aria-label="t('Close')"
        @click="moreOpen = false"
      ></button>
      <div :class="$style.panel">
        <span
          class="text-title-2xs"
          :class="$style.panelTitle"
        >
          {{ t('Tools') }}
        </span>
        <div :class="$style.tools">
          <NuxtLink
            v-for="tool in tools"
            :key="tool.path"
            :to="localePath(tool.path)"
            class="text-body-strong-sm"
          >
            <span :class="$style.toolIcon">
              <BrickIcon
                :name="tool.icon"
                class="size-5"
              />
            </span>
            {{ tool.name }}
            <LabNewBadge v-if="tool.isNew" />
          </NuxtLink>
        </div>
        <span
          class="text-title-2xs"
          :class="$style.panelTitle"
        >
          {{ t('Games') }}
        </span>
        <div :class="$style.games">
          <NuxtLink
            v-for="game in games"
            :key="game.id"
            :to="localePath(`/${game.id}`)"
            class="text-body-strong-xs"
          >
            <img
              :src="game.cover"
              :alt="game.title"
              aria-hidden="true"
              width="48"
              height="48"
            />
            <span class="truncate">{{ game.title }}</span>
          </NuxtLink>
        </div>
      </div>
    </div>
  </Transition>

  <nav
    :class="$style.dock"
    :data-hidden="(hidden && !moreOpen) || undefined"
    :aria-label="t('Mobile navigation')"
    data-testid="mobile-nav"
  >
    <div
      :class="$style.items"
      :style="{ '--i': activeIndex }"
    >
      <!-- The gold pill under the open section slides from item to item. -->
      <i
        v-if="activeIndex >= 0 && !items[activeIndex]?.main"
        :class="$style.pill"
        aria-hidden="true"
      ></i>
      <template
        v-for="(item, index) in items"
        :key="item.key"
      >
        <button
          v-if="item.key === 'more'"
          type="button"
          :class="$style.item"
          :data-active="index === activeIndex || undefined"
          :aria-expanded="moreOpen"
          data-testid="mobile-more-toggle"
          @click="moreOpen = !moreOpen"
        >
          <BrickIcon
            :name="moreOpen ? 'close' : item.icon"
            class="size-5"
          />
          <span class="text-body-strong-2xs">{{ item.name }}</span>
        </button>
        <NuxtLink
          v-else
          :to="localePath(item.path)"
          :class="[$style.item, item.main && $style.main]"
          :data-active="index === activeIndex || undefined"
          :aria-current="index === activeIndex ? 'page' : undefined"
        >
          <span
            v-if="item.main"
            :class="$style.coin"
          >
            <BrickIcon
              :name="item.icon"
              class="size-6"
            />
          </span>
          <BrickIcon
            v-else
            :name="item.icon"
            class="size-5"
          />
          <span class="text-body-strong-2xs">{{ item.name }}</span>
        </NuxtLink>
      </template>
    </div>
  </nav>
</template>

<script setup lang="ts">
  // The phone menu: a floating dock with the four main places and "More" (every tool and game page). The open
  // section sits on a gold pill that slides between items; the AI strategy in the middle is a gold coin. The dock
  // slides away while the page scrolls down and comes back on the way up.
  import { LAB_GAME_IDS, LAB_GAMES } from '@/data/lab'

  interface Item {
    icon: IconName
    key: string
    main?: boolean
    name: string
    path: string
  }

  /** Scroll distance that counts as a direction change, so a shaky thumb does not flicker the dock. */
  const SCROLL_STEP = 8

  const { localePath, t } = useLocale()
  const route = useRoute()
  const moreOpen = ref(false)
  const hidden = useMobileDockHidden()
  const items: Item[] = [
    { icon: 'home', key: 'home', name: t('Home'), path: '/' },
    { icon: 'gamepad', key: 'games', name: t('Games'), path: '/games' },
    { icon: 'sparkles', key: 'picker', main: true, name: t('AI strategy'), path: '/picker' },
    { icon: 'layers', key: 'strategies', name: t('Strategies'), path: '/strategies' },
    { icon: 'grid', key: 'more', name: t('More'), path: '' },
  ]
  const games = LAB_GAME_IDS.map((id) => LAB_GAMES[id])
  const tools: { icon: IconName; isNew?: boolean; name: string; path: string }[] = [
    { icon: 'sparkles', name: t('AI strategy picker'), path: '/picker' },
    { icon: 'chart-bar', name: t('Strategy analysis'), path: '/analysis' },
    { icon: 'brain', isNew: true, name: t('AI predictor'), path: '/ai-predictor' },
    { icon: 'layers', name: t('Games for my strategy'), path: '/strategies' },
    { icon: 'scale', name: t('Comparison'), path: '/compare' },
    { icon: 'calculator', name: t('Wagering calculator'), path: '/wagering-calculator' },
  ]

  function isOn(path: string): boolean {
    const localized = localePath(path)
    return route.path === localized || (path !== '/' && route.path.startsWith(`${localized}/`))
  }

  const activeIndex = computed(() => {
    if (moreOpen.value) {
      return items.length - 1
    }
    return items.findIndex((item) => item.path && isOn(item.path))
  })

  let lastY = 0

  function onScroll(): void {
    const y = window.scrollY
    if (Math.abs(y - lastY) < SCROLL_STEP) {
      return
    }
    hidden.value = y > lastY && y > 120
    lastY = y
  }

  watch(
    () => route.fullPath,
    () => {
      moreOpen.value = false
      hidden.value = false
    },
  )

  onMounted(() => {
    lastY = window.scrollY
    window.addEventListener('scroll', onScroll, { passive: true })
  })
  onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))
</script>

<style module>
  .dock {
    display: none;

    @media (max-width: 1024px) {
      position: fixed;
      right: 12px;
      bottom: calc(10px + env(safe-area-inset-bottom));
      left: 12px;
      z-index: var(--z-header);
      display: block;
      max-width: 520px;
      margin-inline: auto;
      border-radius: 24px;
      background: rgba(16, 22, 38, 0.82);
      box-shadow:
        inset 0 0 0 1px rgba(160, 185, 245, 0.12),
        inset 0 1px 0 rgba(200, 215, 255, 0.1),
        0 18px 40px -12px rgba(0, 0, 0, 0.85);
      backdrop-filter: blur(20px) saturate(160%);
      transition: transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
    }
  }

  /* Fully out of sight, the coin lifted over the dock and its ring included. */
  .dock[data-hidden] {
    transform: translateY(calc(100% + 56px + env(safe-area-inset-bottom)));
  }

  .items {
    position: relative;
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    height: 64px;
    padding: 6px;
  }

  /* Under the open section: a soft gold pill with a gold line on top, moved by the item's index. */
  .pill {
    position: absolute;
    top: 6px;
    bottom: 6px;
    left: 6px;
    width: calc((100% - 12px) / 5);
    border-radius: 18px;
    background: var(--lab-accent-soft);
    transform: translateX(calc(var(--i, 0) * 100%));
    transition: transform 0.35s cubic-bezier(0.3, 1.3, 0.5, 1);

    &::before {
      position: absolute;
      top: 0;
      left: 30%;
      width: 40%;
      height: 2px;
      border-radius: 0 0 2px 2px;
      background: var(--lab-accent);
      content: '';
    }
  }

  .item {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    min-width: 0;
    color: var(--lab-faint);
    cursor: pointer;
    transition: color 0.2s ease;

    span {
      overflow: hidden;
      max-width: 100%;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    &[data-active] {
      color: var(--lab-accent);
    }
  }

  /* The AI strategy: a gold coin lifted out of the dock, ringed by the page colour. */
  .main {
    justify-content: flex-end;
    color: var(--lab-text);

    &[data-active] {
      color: var(--lab-accent);
    }
  }

  .coin {
    position: absolute;
    top: -22px;
    left: 50%;
    display: grid;
    place-items: center;
    width: 54px;
    height: 54px;
    border-radius: 999px;
    background: var(--lab-accent-fill);
    color: var(--lab-ink);
    box-shadow:
      0 0 0 5px var(--lab-base),
      inset 0 0 0 3px rgba(255, 255, 255, 0.3),
      inset 0 -6px 10px rgba(150, 90, 0, 0.35),
      0 10px 26px -6px rgba(255, 180, 31, 0.65);
    transform: translateX(-50%);
    transition: transform 0.2s ease;
  }

  .main:active .coin {
    transform: translateX(-50%) scale(0.94);
  }

  .sheet {
    display: none;

    @media (max-width: 1024px) {
      position: fixed;
      inset: 0;
      z-index: var(--z-header);
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      padding: 0 12px calc(84px + env(safe-area-inset-bottom));
    }
  }

  .backdrop {
    position: absolute;
    inset: 0;
    background: rgba(5, 6, 12, 0.72);
    backdrop-filter: blur(4px);
  }

  .panel {
    position: relative;
    overflow-y: auto;
    width: 100%;
    max-width: 520px;
    max-height: calc(100dvh - 160px);
    margin-inline: auto;
    padding: 16px 12px 12px;
    border-radius: 24px;
    background: var(--lab-surface);
    box-shadow:
      inset 0 0 0 1px var(--lab-line),
      0 24px 60px -20px rgba(0, 0, 0, 0.9);
  }

  .panelTitle {
    display: block;
    padding: 0 6px 10px;
    color: var(--lab-accent);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .tools {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
    margin-bottom: 18px;

    a {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 52px;
      padding: 8px 10px;
      border-radius: 14px;
      background: var(--lab-raised);
      color: var(--lab-text);
    }
  }

  .toolIcon {
    display: grid;
    flex: none;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: 10px;
    background: var(--lab-accent-soft);
    color: var(--lab-accent);
  }

  .games {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px 6px;

    a {
      display: grid;
      justify-items: center;
      gap: 6px;
      min-width: 0;
      color: var(--lab-muted);
    }

    span {
      max-width: 100%;
    }

    img {
      width: 52px;
      height: 52px;
      border-radius: 14px;
      object-fit: cover;
    }
  }
</style>
