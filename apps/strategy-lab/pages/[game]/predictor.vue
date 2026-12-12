<template>
  <div class="lab-page">
    <LabPageHead
      :title="content.h1"
      :lead="content.lead"
      :lang="content.lang"
      :cover="game.cover"
      :eyebrow="t('AI predictor')"
      :breadcrumbs="breadcrumbs"
    >
      <template #aside>
        <LabPredictorAnswer :game="gameId" />
      </template>
    </LabPageHead>
    <LabSection testid="predictor-forecast">
      <LabForecast :game="game.id" />
    </LabSection>
    <LabSection
      band
      :eyebrow="t('Whole session')"
      :title="t('AI strategy for %s', [game.title])"
      :lead="t('For a whole session rather than 10 rounds: the AI picks the betting system and the bet.')"
      testid="predictor-strategy"
    >
      <LabStrategyPicker
        :game="game"
        lockGame
      />
    </LabSection>
    <LabPageArticle :content="content" />
  </div>
</template>

<script setup lang="ts">
  import { getLabGame, type LabGameId, PREDICTOR_GAMES } from '@/data/lab'

  definePageMeta({
    key: (route) => route.path,
    validate: (route) => PREDICTOR_GAMES.includes(String(route.params.game) as LabGameId),
  })

  const route = useRoute()
  const { localePath, t } = useLocale()
  const game = getLabGame(String(route.params.game))

  if (!game) {
    throw createError({ fatal: true, statusCode: 404, statusMessage: 'Page not found' })
  }

  const gameId = game.id as LabGameId
  const id = `${game.id}/predictor`

  const content = await usePageContent(id)
  const breadcrumbs = [
    { name: t('Home'), path: localePath('/') },
    { name: game.title, path: localePath(`/${game.id}`) },
    { name: t('Predictor'), path: localePath(`/${id}`) },
  ]

  useSeo({
    breadcrumbs,
    content,
    id,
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
