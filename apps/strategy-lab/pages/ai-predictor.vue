<template>
  <div class="lab-page">
    <LabPageHead
      :title="content.h1"
      :lead="content.lead"
      :lang="content.lang"
      :eyebrow="t('AI predictor')"
      :breadcrumbs="breadcrumbs"
    />
    <LabSection testid="ai-forecast">
      <LabForecast :game="queryGame" />
    </LabSection>
    <LabSection
      band
      :eyebrow="t('One game')"
      :title="t('Predictor pages')"
      testid="ai-predictor-pages"
    >
      <nav class="flex flex-wrap gap-3">
        <NuxtLink
          v-for="page in predictorPages"
          :key="page.id"
          :to="localePath(`/${page.id}/predictor`)"
          class="lab-btn lab-btn--ghost"
          :data-testid="`ai-predictor-page-${page.id}`"
        >
          <BrickIcon
            name="brain"
            class="size-5"
          />
          {{ t('%s predictor', [page.title]) }}
          <LabNewBadge />
        </NuxtLink>
      </nav>
    </LabSection>
    <LabMoreTools
      exclude="predictor"
      testid="ai-tools"
    />
    <LabPageArticle :content="content" />
  </div>
</template>

<script setup lang="ts">
  import { LAB_GAMES, PREDICTOR_GAMES } from '@/data/lab'

  // The predictor on every Original it can play. A click on a game page or in the game sheet opens it on that Original
  // (usePredictorGame); `?game=<alias>` does the same for links from outside. The games with a predictor landing of
  // their own are linked below it.
  const { localePath, t } = useLocale()
  const predictorPages = PREDICTOR_GAMES.map((id) => ({ id, title: LAB_GAMES[id].title }))
  const route = useRoute()
  const clicked = usePredictorGame()
  const opened = ref<string>()
  const queryGame = computed(() => (typeof route.query.game === 'string' ? route.query.game : opened.value))

  // One click opens the hub on its game once: the next visit starts from the game list again.
  watch(
    clicked,
    (alias) => {
      if (alias) {
        opened.value = alias
        clicked.value = undefined
      }
    },
    { immediate: true },
  )

  const content = await usePageContent('ai-predictor')
  const breadcrumbs = [
    { name: t('Home'), path: localePath('/') },
    { name: t('AI predictor'), path: localePath('/ai-predictor') },
  ]

  useSeo({
    breadcrumbs,
    content,
    id: 'ai-predictor',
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
