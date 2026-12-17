<template>
  <div class="lab-page">
    <LabPageHead
      :title="content.h1"
      :lead="content.lead"
      :lang="content.lang"
      :eyebrow="t('Strategy analysis')"
      :breadcrumbs="breadcrumbs"
    >
      <template #aside>
        <LabToolAnswer tool="analysis" />
      </template>
    </LabPageHead>
    <LabSection testid="analysis-tool">
      <LabAnalysisWidget
        :key="widgetKey"
        :game="game"
        :tactic="tactic"
        :autorun="autorun"
        allTactics
        testid="analysis-page-widget"
      />
    </LabSection>
    <LabSection
      band
      :title="t('Recommended games')"
      :lead="t('Tap a game: test a strategy on it, let the AI pick one, or compare it.')"
      :linkPath="localePath('/games#category=original')"
      :linkLabel="t('View all')"
      testid="analysis-originals"
    >
      <LabGameRail
        :games="ORIGINALS"
        testid="analysis-originals-rail"
      />
    </LabSection>
    <LabMoreTools
      exclude="analysis"
      testid="analysis-tools"
    />
    <LabPageArticle :content="content" />
  </div>
</template>

<script setup lang="ts">
  // Strategy analysis for any catalogue game. `?game=<alias>&tactic=<id>&run=1` (from the game sheet, the
  // comparison and the strategy guide) opens it on that game and tactic and starts the run.
  import type { StrategyId } from '@/data/site'

  import { ORIGINALS } from '@/data/catalog'
  import { ALL_TACTICS, type LabGame } from '@/data/lab'
  import { toolOptions } from '@/utils/tool-options'

  const { localePath, t } = useLocale()
  const route = useRoute()
  const catalog = useCatalog()
  const content = await usePageContent('analysis')
  const breadcrumbs = [
    { name: t('Home'), path: localePath('/') },
    { name: t('Strategy analysis'), path: localePath('/analysis') },
  ]

  // Read on the client only: the prerendered page has no query, so the first render matches it.
  const game = shallowRef<LabGame>()
  const tactic = ref<StrategyId>('martingale')
  const autorun = ref(false)
  const widgetKey = ref(0)

  async function applyQuery(): Promise<void> {
    const options = toolOptions(route)
    const id = options.get('game') ?? ''
    if (!id && !options.has('tactic') && widgetKey.value === 0) {
      return
    }
    const path = route.fullPath
    const wanted = options.get('tactic') ?? ''
    const selected = id ? await catalog.resolve(id) : undefined
    if (path !== route.fullPath) {
      return
    }
    game.value = selected
    tactic.value = ALL_TACTICS.find((item) => item === wanted) ?? 'martingale'
    autorun.value = options.get('run') === '1' && (Boolean(game.value) || Boolean(wanted))
    widgetKey.value += 1
  }

  onMounted(applyQuery)
  watch(() => route.fullPath, applyQuery)

  useSeo({
    breadcrumbs,
    content,
    id: 'analysis',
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
