<template>
  <div :class="$style.page">
    <section :class="$style.hero">
      <div
        class="lab-shell"
        :class="$style.heroTop"
      >
        <div :class="$style.heroText">
          <span
            class="lab-chip"
            :class="$style.pill"
          >
            <i
              class="lab-live"
              aria-hidden="true"
            ></i>
            {{ t('AI strategy lab · no sign-up') }}
          </span>
          <h1
            class="text-display-lg tb:text-display-md mb:text-display-sm"
            :lang="content.lang"
          >
            {{ content.h1 }}
          </h1>
          <p
            class="text-body-lg mb:text-body-md"
            :lang="content.lang"
          >
            {{ content.lead }}
          </p>
          <div
            :class="$style.shortcuts"
            :lang="content.lang"
            data-testid="home-calculators"
          >
            <NuxtLink
              v-for="item in content.shortcuts"
              :key="item.game"
              :to="localePath('/' + item.game + (item.game === 'picker' ? '' : '#calculator'))"
              class="text-body-strong-sm"
              @click="track({ event: 'tool_select', game: item.game, surface: 'home' })"
            >
              {{ item.label }}
              <BrickIcon
                name="chevron-right"
                class="size-4 shrink-0"
                aria-hidden="true"
              />
            </NuxtLink>
          </div>
          <dl :class="$style.stats">
            <div>
              <dt class="text-body-xs">{{ t('games in the catalogue') }}</dt>
              <dd class="text-title-xl">{{ formatNumber(meta.total) }}</dd>
            </div>
            <div>
              <dt class="text-body-xs">{{ t('betting systems') }}</dt>
              <dd class="text-title-xl">{{ ALL_TACTICS.length }}</dd>
            </div>
            <div>
              <dt class="text-body-xs">{{ t('sessions in every check') }}</dt>
              <dd class="text-title-xl">{{ formatNumber(LAB_CHECK_SESSIONS) }}</dd>
            </div>
          </dl>
        </div>
        <LabHeroVideo :class="$style.visual" />
      </div>
      <div
        class="lab-shell"
        :class="$style.composer"
      >
        <LabStrategyPicker openPage />
      </div>
    </section>

    <LabSection
      :eyebrow="t('The lab tools')"
      :title="t('Everything for a strategy in one place')"
      testid="home-tools"
    >
      <LazyLabToolGrid
        data-allow-mismatch
        hydrateOnVisible
      />
    </LabSection>

    <LabSection
      band
      :eyebrow="t('Popular')"
      :title="t('Top games right now')"
      :lead="
        t('The games people play most at the moment. Tap one: AI strategy, a test of your tactic, comparison.')
      "
      :linkPath="localePath('/games')"
      :linkLabel="t('All %s games', [formatNumber(meta.total)])"
      testid="home-top"
    >
      <LazyLabGameRail
        :games="topGames"
        data-allow-mismatch
        hydrateOnVisible
        ranked
        hideProvider
        testid="home-top-rail"
      />
    </LabSection>

    <LabSection
      v-if="content.forecast"
      :eyebrow="t('AI predictor')"
      :title="content.forecast.title"
      :lead="content.forecast.lead"
      :lang="content.lang"
      :linkPath="localePath('/ai-predictor')"
      :linkLabel="t('All predictors')"
      testid="home-forecast"
    >
      <LazyLabForecast
        data-allow-mismatch
        hydrateOnVisible
      />
    </LabSection>

    <section :class="$style.band">
      <div class="lab-shell">
        <LazyLabDailyTops
          data-allow-mismatch
          hydrateOnVisible
        />
      </div>
    </section>

    <LabSection
      :eyebrow="t('Strategy first')"
      :title="t('Pick a strategy, get the games')"
      :lead="
        t(
          'Choose a betting system: the lab plays it in every game of its picks and ranks where it reaches the goal most often.',
        )
      "
      :linkPath="localePath('/strategies')"
      :linkLabel="t('How each strategy works')"
      testid="home-game-picker"
    >
      <LazyLabGamePicker
        data-allow-mismatch
        hideProvider
        hydrateOnVisible
      />
    </LabSection>

    <LabSection
      band
      :eyebrow="t('RTP rating')"
      :title="t('Games with the highest RTP')"
      :lead="t('RTP up to %s: the more a game returns, the longer a strategy lasts.', [topRtp])"
      :linkPath="localePath('/games#sort=rtp')"
      :linkLabel="t('View all')"
      testid="home-rtp"
    >
      <LazyLabRtpLegend
        data-allow-mismatch
        hydrateOnVisible
      />
      <LazyLabGameRail
        :games="byRtp"
        data-allow-mismatch
        hideProvider
        hydrateOnVisible
        testid="home-rtp-rail"
      />
    </LabSection>

    <LazyLabPageArticle
      :class="$style.article"
      :content="content"
      data-allow-mismatch
      hydrateOnVisible
    />
  </div>
</template>

<script setup lang="ts">
  // The home page in the order a visitor needs it: build a strategy, see every tool, what is played now, the
  // predictor, today's tops, a strategy first, the RTP rating, then the long read. No block names a brand.
  // Everything under the hero is prerendered HTML that loads its script and hydrates only when it scrolls into
  // view (`hydrateOnVisible`), so the first screen is interactive sooner. By then the layout has applied the
  // visitor's currency and region, so amounts, numbers and dates differ from the prerendered ones on purpose:
  // `data-allow-mismatch` lets Vue patch them without reporting a hydration error. Vue checks it for an element's
  // whole text, so a number next to an icon sits in its own span.
  import { FEATURED_GAMES, getGameRtp } from '@/data/catalog'
  import meta from '@/data/catalog-meta.json'
  import { ALL_TACTICS, LAB_CHECK_SESSIONS } from '@/data/lab'
  import { getPopular } from '@/data/popular'

  /** Places of the top list. */
  const TOP = 10

  const { track } = useAnalytics()
  const { localePath, t } = useLocale()
  const { formatNumber, formatPercent } = useMarket()
  const topGames = getPopular(TOP)
  // The games the lab recommends by RTP, highest first.
  const byRtp = FEATURED_GAMES.toSorted((left, right) => getGameRtp(right) - getGameRtp(left))
  const topRtp = formatPercent(byRtp[0] ? getGameRtp(byRtp[0]) : 0, 1)
  const config = useRuntimeConfig()
  const content = await usePageContent('index')

  useSeo({
    content,
    id: 'index',
    schema: [
      {
        '@type': 'WebApplication',
        applicationCategory: 'EducationalApplication',
        name: config.public.siteName,
        offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
        operatingSystem: 'Any',
      },
    ],
  })
</script>

<style module>
  .page {
    display: flex;
    flex-direction: column;
    gap: 72px;

    @media (max-width: 1024px) {
      gap: 56px;
    }

    @media (max-width: 600px) {
      gap: 40px;
    }
  }

  .hero {
    position: relative;
    display: grid;
    gap: 32px;
    overflow-x: clip;
    padding-top: 48px;

    @media (max-width: 1024px) {
      gap: 24px;
      padding-top: 32px;
    }

    @media (max-width: 600px) {
      gap: 20px;
      padding-top: 20px;
    }
  }

  .heroTop {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    align-items: center;
    gap: 24px;

    @media (max-width: 1024px) {
      grid-template-columns: minmax(0, 1fr);
      gap: 0;
    }
  }

  /* The video fades out on every side, so it may overlap the space around it. On one column it lies under the
     text as a dimmed background, so the heading stays readable. There its light (halo, turning rays, flare: about
     twice the frame's width) is clipped at the screen edges: the box spans the whole row, the screen, with room
     above and below for the light, and the stage of the video sits centred in it. The hero's overflow-x: clip
     alone let the light widen the page where clip does not apply (Safari before 16, some WebKit builds with the
     turning rays: 390 → 1088 px); hidden overflow works everywhere and only decoration is in this box. */
  .visual {
    --glow-room: 240px;

    justify-self: end;
    max-width: 520px;
    margin-block: -72px -56px;

    @media (max-width: 1024px) {
      position: absolute;
      top: calc(-32px - var(--glow-room));
      left: 0;
      overflow: hidden;
      width: 100%;
      max-width: none;
      margin: 0;
      padding-block: var(--glow-room);
      opacity: 0.45;
    }
  }

  .heroText {
    position: relative;
    z-index: 1;
    display: grid;
    justify-items: start;
    gap: 18px;

    /* Widths in em, not ch: Gilroy's tabular zero is 0.63 em (17ch = 10.7em), the fallback font's is narrower, so a
       ch width would rewrap the text when Gilroy arrives and shift the page. */
    h1 {
      max-width: 10.7em;
      color: var(--lab-text);
      text-wrap: balance;
    }

    p {
      max-width: 36.5em;
      color: var(--lab-muted);
    }

    @media (max-width: 600px) {
      gap: 14px;
    }
  }

  .shortcuts {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    max-width: 540px;

    a {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 4px;
      min-height: 48px;
      padding: 8px 12px;
      border: 1px solid var(--lab-accent-line);
      border-radius: 14px;
      background: var(--lab-surface);
      color: var(--lab-text);
      overflow-wrap: anywhere;

      &:hover,
      &:focus-visible {
        border-color: var(--lab-accent);
        color: var(--lab-accent);
      }

      svg {
        color: var(--lab-accent);
      }
    }
  }

  .pill {
    gap: 10px;
    min-height: 32px;
    padding: 0 14px 0 12px;
    color: var(--lab-text);
  }

  /* Three numbers of the lab straight on the hero, no box: only hairlines between them. Labels sit on one line,
     so the numbers stay on one baseline. */
  .stats {
    display: flex;
    margin-top: 6px;

    div {
      display: flex;
      flex-direction: column-reverse;
      justify-content: flex-end;
      gap: 2px;
      min-width: 0;
      padding-inline: 28px;
    }

    div:first-child {
      padding-left: 0;
    }

    div + div {
      border-left: 1px solid var(--lab-line);
    }

    dd {
      color: var(--lab-text);
      font-variant-numeric: tabular-nums;
    }

    div:first-child dd {
      color: var(--lab-accent);
    }

    dt {
      color: var(--lab-muted);
      white-space: nowrap;
    }

    @media (max-width: 600px) {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      width: 100%;

      div {
        padding-inline: 12px;
      }

      dt {
        white-space: normal;
      }
    }
  }

  .composer {
    position: relative;
    z-index: 1;
  }

  .band {
    padding-block: 56px;
    border-block: 1px solid var(--lab-line-soft);
    background: var(--lab-band);

    @media (max-width: 600px) {
      padding-block: 36px;
    }
  }

  /* The article is a band too: it follows the RTP band without a gap. */
  .article {
    margin-top: -72px;

    @media (max-width: 1024px) {
      margin-top: -56px;
    }

    @media (max-width: 600px) {
      margin-top: -40px;
    }
  }
</style>
