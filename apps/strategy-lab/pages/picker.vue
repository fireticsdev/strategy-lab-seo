<template>
  <div class="lab-page">
    <LabPageHead
      :title="content.h1"
      :lead="content.lead"
      :lang="content.lang"
      :eyebrow="t('AI strategy')"
      :breadcrumbs="breadcrumbs"
    >
      <template #aside>
        <LabToolAnswer tool="picker" />
      </template>
    </LabPageHead>
    <LabSection testid="picker-tool">
      <LabStrategyPicker
        :key="pickerKey"
        :game="game"
        :budget="budget"
        :goal="goal"
        :autorun="autorun"
      />
    </LabSection>
    <LabSection
      band
      :title="t('Lab picks')"
      :lead="t('Tap a game: let the AI pick a strategy for it, test one, or compare it.')"
      :linkPath="localePath('/games#category=poggiplay')"
      :linkLabel="t('View all')"
      testid="picker-poggiplay"
    >
      <LabGameRail
        :games="POGGIPLAY"
        testid="picker-poggiplay-rail"
      />
    </LabSection>
    <LabMoreTools
      exclude="picker"
      testid="picker-tools"
    />
    <LabPageArticle :content="content" />
  </div>
</template>

<script setup lang="ts">
  import { POGGIPLAY } from '@/data/catalog'
  // AI strategy picker for any catalogue game. `?game=<alias>&run=1` (from the home form, the game sheet and the
  // comparison) opens it on that game and starts the search; the home form also passes `budget` (USD) and `goal`.
  import { LAB_BUDGET_LIMITS, LAB_GOALS, type LabGame, type LabGoal } from '@/data/lab'
  import { toolOptions } from '@/utils/tool-options'

  const { localePath, t } = useLocale()
  const route = useRoute()
  const catalog = useCatalog()
  const content = await usePageContent('picker')
  const breadcrumbs = [
    { name: t('Home'), path: localePath('/') },
    { name: t('AI strategy picker'), path: localePath('/picker') },
  ]

  // Read on the client only: the prerendered page has no query, so the first render matches it.
  const game = shallowRef<LabGame>()
  const autorun = ref(false)
  const budget = ref(100)
  const goal = ref<LabGoal>('half')
  const pickerKey = ref(0)

  async function applyQuery(): Promise<void> {
    const options = toolOptions(route)
    const id = options.get('game') ?? ''
    if (!id && !options.has('budget') && !options.has('goal') && pickerKey.value === 0) {
      return
    }
    const path = route.fullPath
    budget.value = 100
    goal.value = 'half'
    const amount = Number(options.get('budget'))
    if (Number.isFinite(amount) && amount >= LAB_BUDGET_LIMITS.min && amount <= LAB_BUDGET_LIMITS.max) {
      budget.value = amount
    }
    const wanted = LAB_GOALS.find((item) => item === options.get('goal'))
    if (wanted) {
      goal.value = wanted
    }
    const selected = id ? await catalog.resolve(id) : undefined
    if (path !== route.fullPath) {
      return
    }
    game.value = selected
    autorun.value = options.get('run') === '1' && Boolean(game.value)
    pickerKey.value += 1
  }

  onMounted(applyQuery)
  watch(() => route.fullPath, applyQuery)

  useSeo({
    breadcrumbs,
    content,
    id: 'picker',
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
