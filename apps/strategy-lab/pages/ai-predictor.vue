<template>
  <div class="lab-page">
    <LabPageHead
      :title="content.h1"
      :lead="content.lead"
      :eyebrow="t('AI predictor')"
      :breadcrumbs="breadcrumbs"
    />
    <LabSection testid="ai-forecast">
      <LabForecast :game="queryGame" />
    </LabSection>
    <LabMoreTools
      exclude="predictor"
      testid="ai-tools"
    />
    <LabPageArticle :content="content" />
  </div>
</template>

<script setup lang="ts">
  // The predictor on every Original it can play. `?game=<alias>` (from a game card or the game sheet) opens it on
  // that Original.
  const { localePath, t } = useLocale()
  const route = useRoute()
  const queryGame = computed(() => (typeof route.query.game === 'string' ? route.query.game : undefined))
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
