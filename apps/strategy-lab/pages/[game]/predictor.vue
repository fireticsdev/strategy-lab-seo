<template>
  <div class="lab-page">
    <LabPageHead
      :toolFirst="Boolean(content.example)"
      :title="content.h1"
      :lead="content.lead"
      :lang="content.lang"
      :cover="game.cover"
      :coverAlt="game.title"
      :eyebrow="t('AI predictor')"
      :breadcrumbs="breadcrumbs"
    >
      <template
        v-if="game.id === 'mines'"
        #actions
      >
        <NuxtLink
          :to="localePath('/mines')"
          class="lab-btn lab-btn--ghost"
        >
          {{ t('%s odds and calculator', [game.title]) }}
        </NuxtLink>
      </template>
      <template #aside>
        <LabRiskExample
          v-if="content.example"
          :copy="content.example"
          kind="signal"
          :lang="content.lang"
        />
        <LabPredictorAnswer
          v-else
          :game="gameId"
        />
      </template>
    </LabPageHead>
    <LabSection testid="predictor-forecast">
      <LabPredictorAnswer
        v-if="content.example"
        :game="gameId"
      />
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
      <div
        :class="$style.related"
        data-testid="predictor-related"
      >
        <NuxtLink
          v-for="link in related"
          :key="link.path"
          :to="link.path"
          class="text-body-strong-sm"
          :class="$style.link"
        >
          {{ link.name }}
          <BrickIcon
            name="arrow-right"
            class="size-4"
          />
        </NuxtLink>
      </div>
    </LabSection>
    <LabPageArticle :content="content" />
  </div>
</template>

<script setup lang="ts">
  import { getLabGame, type LabGameId, PREDICTOR_GAMES } from '@/data/lab'
  import { SYSTEMS_STUDY } from '@/data/research'

  definePageMeta({
    key: (route) => route.path,
    validate: (route) => PREDICTOR_GAMES.includes(String(route.params.game) as LabGameId),
  })

  const route = useRoute()
  const { localePath, t } = useLocale()
  const { formatNumber } = useMarket()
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

  // Where to go deeper: the game's odds, the most searched system and the study of all eight. Named by what each page
  // answers, so the links also tell crawlers what the pages are about.
  const related = [
    { name: t('%s odds and calculator', [game.title]), path: localePath(`/${game.id}`) },
    { name: t('Martingale simulator'), path: localePath('/strategies/martingale') },
    {
      name: t('Do betting systems work? %s systems in %s sessions', [
        SYSTEMS_STUDY.strategies.length,
        formatNumber(SYSTEMS_STUDY.sessions),
      ]),
      path: localePath('/research/betting-systems'),
    },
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

<style module>
  /* Links to the game's odds, Martingale and the study, under the strategy picker. */
  .related {
    display: flex;
    flex-wrap: wrap;
    gap: 12px 32px;
    margin-top: 32px;
  }

  .link {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--lab-accent);
  }

  .link:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
</style>
