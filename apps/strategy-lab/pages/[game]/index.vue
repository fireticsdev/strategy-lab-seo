<template>
  <div class="lab-page">
    <LabPageHead
      :title="content.h1"
      :lead="content.lead"
      :cover="game.cover"
      :eyebrow="t('AI strategy')"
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
        <LabQuickAnswer :game="gameId" />
      </template>
    </LabPageHead>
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
      <LabAnalysisWidget
        :game="game"
        lockGame
        testid="game-analysis-widget"
      />
    </LabSection>
    <LabSection
      band
      :eyebrow="t('One round')"
      :title="t('Chance calculator')"
      testid="game-chance"
    >
      <LabChanceCalculator :game="gameId" />
    </LabSection>
    <LabMoreTools
      exclude="analysis"
      testid="game-links"
    />
    <LabPageArticle :content="content" />
  </div>
</template>

<script setup lang="ts">
  import { getPredictorGame, getPredictorPath } from '@/data/catalog'
  import { getLabGame, LAB_GAME_IDS, type LabGameId } from '@/data/lab'

  definePageMeta({
    key: (route) => route.path,
    validate: (route) => LAB_GAME_IDS.includes(String(route.params.game) as LabGameId),
  })

  const route = useRoute()
  const { localePath, t } = useLocale()
  const game = getLabGame(String(route.params.game))

  if (!game) {
    throw createError({ fatal: true, statusCode: 404, statusMessage: 'Page not found' })
  }

  const gameId = game.id as LabGameId
  const content = await usePageContent(game.id)
  // The predictor plays the recommended Original of this mechanic (Aviaspin for Aviator, Tower for Mines…).
  const original = getPredictorGame(game.id)
  const predictorPath = original && getPredictorPath(original)
  const predictor = original && predictorPath ? { path: predictorPath, title: original.title } : undefined
  const breadcrumbs = [
    { name: t('Home'), path: localePath('/') },
    { name: game.title, path: localePath(`/${game.id}`) },
  ]

  useSeo({
    breadcrumbs,
    content,
    id: game.id,
    schema: [
      {
        '@type': 'WebApplication',
        applicationCategory: 'EducationalApplication',
        name: content.h1,
        offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
        operatingSystem: 'Any',
      },
    ],
  })
</script>
