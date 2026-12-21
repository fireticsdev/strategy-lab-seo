<template>
  <div class="lab-page">
    <LabPageHead
      :title="content.h1"
      :lead="content.lead"
      :lang="content.lang"
      :eyebrow="t('Calculator')"
      :breadcrumbs="breadcrumbs"
    />
    <LabSection testid="wagering-tool">
      <LabWageringCalculator
        v-if="content.wager"
        :copy="content.wager"
      />
    </LabSection>
    <LabMoreTools
      exclude="wagering"
      testid="wagering-tools"
    />
    <LabPageArticle :content="content" />
  </div>
</template>

<script setup lang="ts">
  const { localePath, t } = useLocale()
  const content = await usePageContent('wagering-calculator')
  const breadcrumbs = [
    { name: t('Home'), path: localePath('/') },
    { name: t('Wagering calculator'), path: localePath('/wagering-calculator') },
  ]

  useSeo({
    breadcrumbs,
    content,
    id: 'wagering-calculator',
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
