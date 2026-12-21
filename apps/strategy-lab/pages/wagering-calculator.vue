<template>
  <div class="lab-page">
    <LabPageHead
      :title="content.h1"
      :lead="content.lead"
      :lang="content.lang"
      :eyebrow="t('Calculator')"
      :breadcrumbs="breadcrumbs"
    >
      <template
        v-if="!content.wagerUpdate"
        #aside
      >
        <dl
          class="lab-card"
          :class="$style.formulas"
        >
          <div>
            <dt class="text-body-xs">{{ t('Total to wager') }}</dt>
            <dd class="text-title-md">{{ t('bonus × wagering') }}</dd>
          </div>
          <div>
            <dt class="text-body-xs">{{ t('Expected loss') }}</dt>
            <dd class="text-title-md">{{ t('total to wager × (1 − RTP)') }}</dd>
          </div>
          <div>
            <dt class="text-body-xs">{{ t('Bonus value') }}</dt>
            <dd class="text-title-md">{{ t('bonus − expected loss') }}</dd>
          </div>
        </dl>
      </template>
    </LabPageHead>
    <LabSection testid="wagering-tool">
      <LabWageringCalculator :updateNote="content.wagerUpdate" />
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

<style module>
  /* The three formulas behind the calculator, one per line. */
  .formulas {
    display: grid;
    overflow: hidden;

    > div {
      display: grid;
      grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
      align-items: center;
      gap: 12px;
      padding: 16px 20px;
    }

    > div + div {
      border-top: 1px solid var(--lab-line-soft);
    }

    dt {
      color: var(--lab-muted);
    }

    dd {
      color: var(--lab-text);
    }

    @media (max-width: 600px) {
      > div {
        grid-template-columns: minmax(0, 1fr);
        gap: 4px;
        padding: 12px 16px;
      }
    }
  }
</style>
