<template>
  <footer :class="$style.footer">
    <div
      class="lab-shell"
      :class="$style.grid"
    >
      <div :class="$style.about">
        <NuxtLink
          :to="localePath('/')"
          :aria-label="SITE_NAME"
        >
          <LabAppLogo />
        </NuxtLink>
        <p class="text-body-sm">
          {{ t('AI tools to build a casino strategy and pick the games for it.') }}
        </p>
        <div class="flex flex-wrap gap-2">
          <LabCurrencySwitcher />
          <LabMarketSwitcher />
        </div>
      </div>
      <nav
        v-for="column in columns"
        :key="column.title"
        :class="$style.column"
        :data-wide="column.wide || undefined"
        :aria-label="column.title"
      >
        <h2 class="text-title-2xs">{{ column.title }}</h2>
        <div>
          <NuxtLink
            v-for="item in column.links"
            :key="item.path"
            :to="localePath(item.path)"
            class="text-body-sm"
          >
            {{ item.name }}
            <LabNewBadge v-if="item.isNew" />
          </NuxtLink>
        </div>
      </nav>
    </div>
    <div
      class="lab-shell text-body-xs"
      :class="$style.base"
    >
      <div :class="$style.site">
        <span>© {{ year }} {{ SITE_NAME }}</span>
        <NuxtLink
          v-for="page in infoPages"
          :key="page.id"
          :to="localePath(page.path)"
          :data-testid="`footer-${page.id}`"
        >
          {{ page.name }}
        </NuxtLink>
      </div>
      <!-- The page in every language it is written in: plain links, so crawlers reach each version from any page. -->
      <p
        v-if="languages.length > 1"
        :class="$style.languages"
      >
        <BrickIcon
          name="globe"
          class="size-4"
        />
        <NuxtLink
          v-for="language in languages"
          :key="language.code"
          :to="language.path"
          :hreflang="language.code"
          :lang="language.code"
          :aria-current="language.code === locale ? 'true' : undefined"
          @click="storeLocale(language.code)"
        >
          {{ language.name }}
        </NuxtLink>
      </p>
      <p>
        <span :class="$style.age">18+</span>
        {{ t('Results are simulations.') }}
      </p>
    </div>
  </footer>
</template>

<script setup lang="ts">
  import { LAB_GAME_IDS, LAB_GAMES, PREDICTOR_GAMES } from '@/data/lab'
  import { getLocalizedPath, getPageIdOfPath, LOCALE_NAMES, LOCALES, SITE_NAME } from '@/data/site'
  import { storeLocale } from '@/utils/browser-locale'

  interface FooterLink {
    isNew?: boolean
    name: string
    path: string
  }

  const { locale, localePath, t } = useLocale()
  const route = useRoute()
  const year = new Date().getFullYear()
  const infoPages = useInfoPages()

  const languages = computed(() => {
    const path = getPageIdOfPath(route.path)
    const id = hasPageContent(path) ? path : 'index'

    return LOCALES.filter((code) => isPageTranslated(id, code)).map((code) => ({
      code,
      name: LOCALE_NAMES[code],
      path: getLocalizedPath(id, code),
    }))
  })

  // The predictor landings only (/aviator/predictor), named by their page's game, the query they answer. The other
  // Originals are chosen on the hub itself: a link per game with a parameter would be one more address of one page.
  const predictors: FooterLink[] = PREDICTOR_GAMES.map((id) => ({
    name: t('%s predictor', [LAB_GAMES[id].title]),
    path: `/${id}/predictor`,
  }))
  const columns: { links: FooterLink[]; title: string; wide?: boolean }[] = [
    {
      links: [
        { name: t('All games'), path: '/games' },
        ...LAB_GAME_IDS.map((id) => ({ name: LAB_GAMES[id].title, path: `/${id}` })),
        { name: t('Comparison'), path: '/compare' },
      ],
      title: t('Games'),
      wide: true,
    },
    {
      links: [{ isNew: true, name: t('AI predictor'), path: '/ai-predictor' }, ...predictors],
      title: t('Predictors'),
    },
    {
      links: [
        { name: t('AI strategy picker'), path: '/picker' },
        { name: t('Strategy analysis'), path: '/analysis' },
        { name: t('Games for my strategy'), path: '/strategies' },
        { name: 'Martingale', path: '/strategies/martingale' },
        { name: 'Fibonacci', path: '/strategies/fibonacci' },
        { name: "D'Alembert", path: '/strategies/dalembert' },
        { name: 'Paroli', path: '/strategies/paroli' },
        { name: 'Labouchère', path: '/strategies/labouchere' },
        { name: '1-3-2-6', path: '/strategies/one-three-two-six' },
        { name: t('Wagering calculator'), path: '/wagering-calculator' },
        { name: t('Methodology'), path: '/methodology' },
        { isNew: true, name: t('Betting systems study'), path: '/research/betting-systems' },
      ],
      title: t('Tools'),
    },
  ]
</script>

<style module>
  /* The games list is the long one: it runs in two columns, so the footer stays one compact strip. */
  .footer {
    padding-block: 40px 24px;
    border-top: 1px solid var(--lab-line-soft);
    background: var(--lab-band);

    @media (max-width: 1024px) {
      padding-bottom: calc(96px + env(safe-area-inset-bottom));
    }
  }

  .grid {
    display: grid;
    grid-template-columns: minmax(0, 1.3fr) minmax(0, 1.3fr) repeat(2, minmax(0, 1fr));
    gap: 32px;

    @media (max-width: 1024px) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 28px 24px;
    }

    @media (max-width: 600px) {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .about {
    display: grid;
    align-content: start;
    justify-items: start;
    gap: 14px;

    p {
      /* 34ch of Gilroy, in em so the fallback font wraps the same (see pages/index.vue). */
      max-width: 21.4em;
      color: var(--lab-muted);
    }

    @media (max-width: 1024px) {
      grid-column: 1 / -1;
    }
  }

  .column {
    display: grid;
    align-content: start;
    gap: 14px;

    h2 {
      color: var(--lab-faint);
      letter-spacing: 0.1em;
      text-transform: uppercase;
    }

    > div {
      display: grid;
      gap: 10px;
    }

    &[data-wide] > div {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      column-gap: 16px;
    }

    a {
      overflow: hidden;
      color: var(--lab-muted);
      text-overflow: ellipsis;
      white-space: nowrap;
      transition: color 0.15s ease;
    }

    a:hover {
      color: var(--lab-accent);
    }

    @media (max-width: 1024px) {
      &[data-wide] {
        grid-column: 1 / -1;
      }
    }
  }

  .base {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 24px;
    margin-top: 32px;
    padding-top: 20px;
    border-top: 1px solid var(--lab-line-soft);
    color: var(--lab-faint);

    p {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }
  }

  .site {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 16px;
  }

  .languages a,
  .site a {
    transition: color 0.15s ease;

    &[aria-current] {
      color: var(--lab-muted);
    }

    &:hover {
      color: var(--lab-accent);
    }
  }

  .age {
    display: inline-grid;
    min-width: 30px;
    height: 20px;
    padding: 0 6px;
    place-items: center;
    border: 1px solid var(--lab-line);
    border-radius: 6px;
    color: var(--lab-muted);
    font-weight: 700;
  }
</style>
