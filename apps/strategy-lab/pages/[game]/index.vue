<template>
  <div class="lab-page">
    <LabPageHead
      :toolFirst="isCalculatorFirst"
      :title="content.h1"
      :lead="content.lead"
      :lang="content.lang"
      :cover="game.cover"
      :coverAlt="game.title"
      :eyebrow="isCalculatorFirst ? t('Odds and strategy') : t('AI strategy')"
      :breadcrumbs="breadcrumbs"
    >
      <template #actions>
        <a
          href="#analysis"
          class="lab-btn"
        >
          <BrickIcon
            name="chart-bar"
            class="size-5"
          />
          {{ t('Run the analysis') }}
        </a>
        <a
          v-if="content.wheel && !isCalculatorFirst"
          class="lab-btn lab-btn--ghost"
          href="#calculator"
        >
          {{ t('Chance calculator') }}
        </a>
        <NuxtLink
          v-if="predictor"
          :to="localePath(predictor.path)"
          class="lab-btn lab-btn--ghost"
          data-testid="game-predictor"
        >
          <BrickIcon
            name="brain"
            class="size-5"
          />
          {{ t('Predictor for %s', [predictor.title]) }}
          <LabNewBadge />
        </NuxtLink>
      </template>
      <template #aside>
        <div
          v-if="isCalculatorFirst"
          id="calculator"
          class="scroll-mt-24"
          :class="$style.calculator"
          data-testid="game-chance-first"
        >
          <span
            class="text-title-2xs"
            :class="$style.eyebrow"
          >
            <BrickIcon
              name="calculator"
              class="size-3.5"
            />
            {{ t('Chance calculator') }}
          </span>
          <LabGameRisk
            v-if="content.riskTool"
            :copy="content.riskTool"
            :game="gameId"
            :lang="content.lang"
          />
          <LabChanceCalculator
            v-else
            :game="gameId"
            :comparison="content.comparison"
            :wheel="content.wheel"
            :series="content.series"
            :sourceCopy="locale === 'en' ? content.sourceCopy : undefined"
            :lang="content.lang"
          />
          <a
            v-if="hasOddsTable || content.plinkoOdds"
            href="#odds"
            class="text-body-strong-xs"
            :class="$style.more"
            data-testid="game-odds-link"
          >
            {{ t('All the odds in one table') }}
            <BrickIcon
              name="chevron-down"
              class="size-3.5"
            />
          </a>
        </div>
        <LabQuickAnswer
          v-else
          :game="gameId"
        />
      </template>
    </LabPageHead>
    <LabSection
      v-if="content.plinkoOdds"
      id="odds"
      class="scroll-mt-24"
      :eyebrow="t('Odds table')"
      :title="content.plinkoOdds.heading"
      :lead="content.plinkoOdds.description"
      :lang="content.lang"
      testid="game-odds"
    >
      <LabPlinkoOdds :copy="content.plinkoOdds" />
    </LabSection>
    <LabPageArticle
      v-if="content.comparison"
      :content="content"
      :sources="sources"
    />
    <LabSection
      id="analysis"
      class="scroll-mt-24"
      :eyebrow="t('Strategy analysis')"
      :title="t('Run the analysis')"
      :lead="
        t(
          'Pick the bet, the tactic and the budget: the lab plays 10,000 sessions and compares versions of the game.',
        )
      "
      testid="game-analysis"
    >
      <LabQuickAnswer
        v-if="isCalculatorFirst"
        :game="gameId"
      />
      <LabAnalysisWidget
        :game="game"
        :allTactics="Boolean(content.comparison)"
        lockGame
        testid="game-analysis-widget"
      />
    </LabSection>
    <LabSection
      v-if="hasOddsTable"
      id="odds"
      class="scroll-mt-24"
      :eyebrow="t('Odds table')"
      :title="gameId === 'mines' ? t('Mines odds for every board') : t('%s odds of every cash-out', [game.title])"
      testid="game-odds"
    >
      <LabOddsTable :game="gameId" />
    </LabSection>
    <LabSection
      v-if="!isCalculatorFirst"
      id="calculator"
      class="scroll-mt-24"
      band
      :eyebrow="t('One round')"
      :title="t('Chance calculator')"
      testid="game-chance"
    >
      <LabChanceCalculator
        :game="gameId"
        :wheel="content.wheel"
        :lang="content.lang"
      />
    </LabSection>
    <LabMoreTools
      v-if="!content.comparison"
      exclude="analysis"
      testid="game-links"
    />
    <LabPageArticle
      v-if="!content.comparison"
      :content="content"
      :sources="sources"
    />
  </div>
</template>

<script setup lang="ts">
  import { getPredictorGame } from '@/data/catalog'
  import {
    CALCULATOR_FIRST_GAMES,
    getLabGame,
    LAB_GAME_IDS,
    type LabGameId,
    ODDS_TABLE_GAMES,
    PREDICTOR_GAMES,
  } from '@/data/lab'
  import { PLINKO_CSV } from '@/utils/plinko-audit'

  definePageMeta({
    key: (route) => route.path,
    validate: (route) => LAB_GAME_IDS.includes(String(route.params.game) as LabGameId),
  })

  const route = useRoute()
  const { locale, localePath, t } = useLocale()
  const game = getLabGame(String(route.params.game))

  if (!game) {
    throw createError({ fatal: true, statusCode: 404, statusMessage: 'Page not found' })
  }

  const gameId = game.id as LabGameId
  const sources = game.source ? [game.source] : []
  const content = await usePageContent(game.id)
  // Odds pages open with the calculator; the short strategy answer then leads the analysis section.
  const isCalculatorFirst =
    CALCULATOR_FIRST_GAMES.includes(gameId) || Boolean(content.riskTool || content.comparison || content.series)
  const hasOddsTable = ODDS_TABLE_GAMES.includes(gameId)
  // The predictor plays the recommended Original of this mechanic (Aviaspin for Aviator, Tower for Mines…): the game's
  // own predictor landing when it has one, else the hub, with the Original in the fragment.
  const original = getPredictorGame(game.id)
  const predictor = original
    ? {
        path: PREDICTOR_GAMES.includes(gameId) ? `/${gameId}/predictor` : `/ai-predictor#game=${original.alias}`,
        title: original.title,
      }
    : undefined
  const breadcrumbs = [
    { name: t('Home'), path: localePath('/') },
    { name: game.title, path: localePath(`/${game.id}`) },
  ]

  const { siteName, siteUrl } = useRuntimeConfig().public
  useSeo({
    breadcrumbs,
    content,
    id: game.id,
    schema: [
      ...(content.plinkoOdds && content.lang === 'en'
        ? [
            {
              '@type': 'Dataset',
              creator: { '@type': 'Organization', name: siteName, url: siteUrl },
              description: content.plinkoOdds.description,
              distribution: {
                '@type': 'DataDownload',
                contentUrl: siteUrl + PLINKO_CSV,
                encodingFormat: 'text/csv',
              },
              name: content.plinkoOdds.heading,
              url: `${siteUrl}/plinko#odds`,
              variableMeasured: [
                'Board rows',
                'Slot number from the left',
                'Paths to slot',
                'Total paths',
                'Slot probability',
              ],
            },
          ]
        : []),
      {
        '@type': 'WebApplication',
        applicationCategory: 'EducationalApplication',
        name: content.h1,
        offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
        operatingSystem: 'Any',
      },
    ],
    sources,
  })
</script>

<style module>
  /* The calculator as the first screen of an odds page: the same card as the short answer, a gold line on the left. */
  .calculator {
    display: grid;
    gap: 12px;
    padding: 20px 22px;
    border-radius: var(--lab-radius-lg);
    background: var(--lab-surface);
    box-shadow:
      inset 3px 0 0 var(--lab-accent),
      var(--lab-lift);

    @media (max-width: 600px) {
      padding: 16px;
    }
  }

  /* A plain link down to the odds table of the page. */
  .more {
    display: inline-flex;
    align-items: center;
    justify-self: start;
    gap: 6px;
    color: var(--lab-accent);
  }

  .eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--lab-accent);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }
</style>
