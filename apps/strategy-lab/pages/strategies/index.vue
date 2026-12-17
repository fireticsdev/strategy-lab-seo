<template>
  <div class="lab-page">
    <LabPageHead
      :title="content.h1"
      :lead="content.lead"
      :lang="content.lang"
      :eyebrow="t('Strategies')"
      :breadcrumbs="breadcrumbs"
    />
    <LabSection
      id="games"
      class="scroll-mt-24"
      testid="tactics-steps"
    >
      <LabTacticGuide />
    </LabSection>
    <LabMoreTools
      exclude="strategies"
      testid="tactics-tools"
    />
    <LabPageArticle :content="content" />
  </div>
</template>

<script setup lang="ts">
  // One short screen at a time: choose a strategy, see it play, test it in the games, play (LabTacticGuide).
  import { TACTIC_PAGES } from '@/data/lab'

  const { localePath, t } = useLocale()
  const labels = useLabels()
  const content = await usePageContent('strategies')
  const breadcrumbs = [
    { name: t('Home'), path: localePath('/') },
    { name: t('Tactics'), path: localePath('/strategies') },
  ]

  useSeo({
    breadcrumbs,
    content,
    id: 'strategies',
    items: TACTIC_PAGES.map((id) => ({ name: labels.strategy(id), path: localePath(`/strategies/${id}`) })),
    type: 'CollectionPage',
  })
</script>
