<template>
  <div class="lab-page">
    <LabPageHead
      :title="content.h1"
      :lead="content.lead"
      :lang="content.lang"
      :eyebrow="t('Methodology')"
      :breadcrumbs="breadcrumbs"
    >
      <template #aside>
        <div :class="$style.aside">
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
          <NuxtLink
            :to="localePath('/research/betting-systems')"
            class="text-body-strong-sm"
            :class="$style.study"
            data-testid="methodology-study"
          >
            {{
              t('Data study: %s betting systems × %s sessions', [
                SYSTEMS_STUDY.strategies.length,
                formatNumber(SYSTEMS_STUDY.sessions),
              ])
            }}
            <BrickIcon
              name="arrow-right"
              class="size-4"
            />
          </NuxtLink>
        </div>
      </template>
    </LabPageHead>
    <LabPageArticle
      :content="content"
      :sources="sources"
    />
    <LabMoreTools testid="methodology-tools" />
  </div>
</template>

<script setup lang="ts">
  // How the numbers are made: models, RTP sources, seed, session rules and tests. The facts beside the heading are
  // the constants the code runs with, so the page cannot drift from the simulator.
  import { LAB_GAME_IDS, LAB_GAMES, LAB_ROUNDS, LAB_SEED, LAB_SESSIONS } from '@/data/lab'
  import { SYSTEMS_STUDY } from '@/data/research'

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

  // Every provider page behind the RTP of the page games.
  const sources = LAB_GAME_IDS.flatMap((id) => LAB_GAMES[id].source ?? [])

  useSeo({ breadcrumbs, content, id: 'methodology', sources })
</script>

<style module>
  .aside {
    display: grid;
    gap: 16px;
  }

  /* The data study run with these constants, as a gold-marked link under them. */
  .study {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 20px;
    border-inline-start: 2px solid var(--lab-accent-line);
    background: var(--lab-accent-soft);
    color: var(--lab-text);
  }

  .study:hover {
    color: var(--lab-accent);
  }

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
