<template>
  <div class="lab-page">
    <LabPageHead
      :title="content.h1"
      :lead="content.lead"
      :eyebrow="labels.rule(tactic)"
      :breadcrumbs="breadcrumbs"
    />
    <LabSection
      id="games"
      class="scroll-mt-24"
      testid="tactic-steps"
    >
      <LabTacticGuide :tactic="tactic" />
    </LabSection>
    <LabMoreTools
      exclude="strategies"
      testid="tactic-tools"
    />
    <LabPageArticle :content="content" />
  </div>
</template>

<script setup lang="ts">
  import { TACTIC_PAGES } from '@/data/lab'
  import { type StrategyId } from '@/data/site'

  definePageMeta({
    key: (route) => route.path,
    validate: (route) => TACTIC_PAGES.includes(String(route.params.tactic) as StrategyId),
  })

  const route = useRoute()
  const { localePath, t } = useLocale()
  const labels = useLabels()
  const tactic = String(route.params.tactic) as StrategyId
  const id = `strategies/${tactic}`
  const content = await usePageContent(id)
  const breadcrumbs = [
    { name: t('Home'), path: localePath('/') },
    { name: t('Tactics'), path: localePath('/strategies') },
    { name: labels.strategy(tactic), path: localePath(`/${id}`) },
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
