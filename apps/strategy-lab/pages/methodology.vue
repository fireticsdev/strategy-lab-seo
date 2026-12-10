<template>
  <div class="lab-page">
    <LabPageHead
      :title="content.h1"
      :lead="content.lead"
      :eyebrow="t('Methodology')"
      :breadcrumbs="breadcrumbs"
    >
      <template #aside>
        <dl
          class="lab-card"
          :class="$style.facts"
          data-testid="methodology-facts"
        >
          <div
            v-for="item in facts"
            :key="item.label"
          >
            <dt class="text-body-xs">{{ item.label }}</dt>
            <dd class="text-title-md">{{ item.value }}</dd>
          </div>
        </dl>
      </template>
    </LabPageHead>
    <LabPageArticle :content="content" />
    <LabMoreTools testid="methodology-tools" />
  </div>
</template>

<script setup lang="ts">
  // How the numbers are made: models, RTP sources, seed, session rules and tests. The facts beside the heading are
  // the constants the code runs with, so the page cannot drift from the simulator.
  import { LAB_ROUNDS, LAB_SEED, LAB_SESSIONS } from '@/data/lab'

  const { localePath, t } = useLocale()
  const { formatNumber } = useMarket()
  const content = await usePageContent('methodology')
  const breadcrumbs = [
    { name: t('Home'), path: localePath('/') },
    { name: t('Methodology'), path: localePath('/methodology') },
  ]

  const facts = computed(() => [
    { label: t('Sessions per analysis'), value: formatNumber(LAB_SESSIONS) },
    { label: t('Rounds per session, at most'), value: formatNumber(LAB_ROUNDS) },
    { label: t('Default seed'), value: String(LAB_SEED) },
    { label: t('Interval of a share'), value: t('95% Wilson') },
  ])

  useSeo({ breadcrumbs, content, id: 'methodology' })
</script>

<style module>
  /* The constants of the simulator, one per line. */
  .facts {
    display: grid;
    overflow: hidden;

    > div {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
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
      font-variant-numeric: tabular-nums;
    }
  }
</style>
