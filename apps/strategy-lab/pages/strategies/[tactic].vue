<template>
  <div class="lab-page">
    <LabPageHead
      :title="content.h1"
      :lead="content.lead"
      :lang="content.lang"
      :eyebrow="labels.rule(tactic)"
      :breadcrumbs="breadcrumbs"
      :toolFirst="Boolean(content.example)"
    >
      <template
        v-if="content.example"
        #aside
      >
        <LabRiskExample
          :copy="content.example"
          kind="martingale"
          :lang="content.lang"
        />
      </template>
    </LabPageHead>
    <LabSection
      id="games"
      class="scroll-mt-24"
      testid="tactic-steps"
    >
      <LabTacticGuide :tactic="tactic" />
      <NuxtLink
        :to="localePath('/research/betting-systems')"
        class="text-body-strong-sm"
        :class="$style.study"
        data-testid="tactic-study"
      >
        {{
          t('How %s did against %s other systems in %s sessions', [
            labels.strategy(tactic),
            SYSTEMS_STUDY.strategies.length - 1,
            formatNumber(SYSTEMS_STUDY.sessions),
          ])
        }}
        <BrickIcon
          name="arrow-right"
          class="size-4"
        />
      </NuxtLink>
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
  import { SYSTEMS_STUDY } from '@/data/research'
  import { type StrategyId } from '@/data/site'

  definePageMeta({
    key: (route) => route.path,
    validate: (route) => TACTIC_PAGES.includes(String(route.params.tactic) as StrategyId),
  })

  const route = useRoute()
  const { localePath, t } = useLocale()
  const labels = useLabels()
  const { formatNumber } = useMarket()
  const tactic = String(route.params.tactic) as StrategyId
  const id = `strategies/${tactic}`
  const content = await usePageContent(id)
  const breadcrumbs = [
    { name: t('Home'), path: localePath('/') },
    { name: t('Tactics'), path: localePath('/strategies') },
    { name: labels.strategy(tactic), path: localePath(`/${id}`) },
  ]

  useSeo({
    article: true,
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
  /* The data study where this strategy played against the other seven. */
  .study {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-top: 24px;
    color: var(--lab-accent);
  }

  .study:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
</style>
