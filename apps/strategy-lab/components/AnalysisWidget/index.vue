<template>
  <div
    ref="rootRef"
    :class="$style.root"
    :data-testid="props.testid"
  >
    <form
      v-if="status === 'idle'"
      :class="$style.form"
      @submit.prevent="start"
    >
      <LabGameSelect
        v-if="!props.lockGame"
        v-model="selected"
        :testid="`${props.testid}-game`"
      />

      <LabTacticPick
        v-model="form.strategy"
        :label="t('Tactic')"
        testid="analysis-tactic"
      />

      <LabRunBar
        :label="t('Run the analysis')"
        :hint="t('About %s seconds', [Math.round(ANALYSIS_MS / 1000)])"
        testid="analysis-run-button"
      >
        <LabSelectField
          v-model="form.budget"
          :label="t('Budget')"
          :value="money(form.budget)"
          testid="analysis-budget-select"
        >
          <template #default="{ close }">
            <LabAmountField
              v-model="form.budget"
              bare
              :label="t('Budget')"
              :presets="LAB_BUDGETS"
              :min="LAB_BUDGET_LIMITS.min"
              :max="LAB_BUDGET_LIMITS.max"
              testid="analysis-budget"
              @done="close"
            />
          </template>
        </LabSelectField>
        <LabSelectField
          v-model="form.goal"
          :label="t('Goal')"
          :options="goalOptions"
          testid="analysis-goal"
        />
        <LabSelectField
          v-model="form.target"
          :label="t('Bet')"
          :options="targetOptions"
          testid="analysis-target"
        />
      </LabRunBar>
    </form>

    <LabAnalysisRun
      v-else-if="status === 'running' && analysis.plan.value && analysis.game.value"
      :analysis="analysis"
      :game="analysis.game.value"
      :plan="analysis.plan.value"
      :tacticCount="tactics.length"
    />

    <LabAnalysisResult
      v-else-if="analysis.result.value && analysis.plan.value && analysis.game.value"
      :game="analysis.game.value"
      :plan="analysis.plan.value"
      :result="analysis.result.value"
      @edit="edit"
      @rerun="rerun"
      @tactic="runTactic"
    />
  </div>
</template>

<script setup lang="ts">
  // The analysis widget: input (A), the staged analysis (B, components/AnalysisRun) and the report
  // (C, components/AnalysisResult). Any catalogue game can be picked (components/GameSelect).
  import type { StrategyId } from '@/data/site'

  import {
    ALL_TACTICS,
    getDefaultPlan,
    getDefaultTarget,
    LAB_BUDGET_LIMITS,
    LAB_BUDGETS,
    LAB_GOALS,
    LAB_SEED,
    LAB_SESSIONS,
    LAB_TACTICS,
    type LabGame,
    type LabPlan,
  } from '@/data/lab'
  import { getDefaultGame } from '@/data/popular'
  import { ANALYSIS_MS } from '@/utils/analysis-pace'
  import { getRandomSeed } from '@/utils/sim/rng'

  const props = withDefaults(
    defineProps<{
      /** Compare every betting system, not only the five common ones (tactic pages). */
      allTactics?: boolean
      /** Start the analysis as soon as the widget is on screen (links from the game sheet). */
      autorun?: boolean
      /** Game to start with; any catalogue game can be picked unless lockGame. */
      game?: LabGame
      /** Game pages: the game is fixed. */
      lockGame?: boolean
      tactic?: StrategyId
      testid?: string
    }>(),
    {
      allTactics: false,
      autorun: false,
      game: undefined,
      lockGame: false,
      tactic: 'martingale',
      testid: 'analysis-widget',
    },
  )

  const { t } = useLocale()
  const labLabels = useLabLabels()
  const { money } = useCurrency()
  const analysis = useAnalysis()
  const rootRef = ref<HTMLElement>()

  const selected = shallowRef<LabGame>(props.game ?? getDefaultGame())
  const initial = getDefaultPlan(selected.value, props.tactic)
  const form = reactive({
    budget: initial.budget as number,
    goal: initial.goal,
    strategy: initial.strategy,
    target: initial.target,
  })

  const status = computed(() => analysis.status.value)
  const labGame = computed(() => selected.value)
  const tactics = computed(() =>
    props.allTactics || !LAB_TACTICS.includes(form.strategy) ? ALL_TACTICS : LAB_TACTICS,
  )

  const targetOptions = computed(() =>
    labGame.value.targets.map((item) => ({ label: labLabels.target(labGame.value, item), value: item.id })),
  )
  const goalOptions = computed(() => LAB_GOALS.map((goal) => ({ label: labLabels.goal(goal), value: goal })))

  function edit(): void {
    analysis.status.value = 'idle'
    reveal()
  }

  function plan(seed: number): LabPlan {
    return {
      budget: form.budget,
      game: labGame.value.id,
      goal: form.goal,
      seed,
      sessions: LAB_SESSIONS,
      strategy: form.strategy,
      target: form.target,
    }
  }

  function rerun(): void {
    analysis.run(labGame.value, plan(getRandomSeed()), tactics.value)
    reveal()
  }

  function reveal(): void {
    nextTick(() => rootRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  function runTactic(strategy: StrategyId): void {
    form.strategy = strategy
    analysis.run(labGame.value, plan(LAB_SEED), tactics.value)
    reveal()
  }

  function start(): void {
    analysis.run(labGame.value, plan(LAB_SEED), tactics.value)
    reveal()
  }

  watch(selected, (game) => {
    form.target = getDefaultTarget(game).id
  })

  watch(
    () => props.game,
    (next) => {
      if (next) {
        selected.value = next
      }
    },
  )

  watch(
    () => props.tactic,
    (next) => {
      form.strategy = next
    },
  )

  onMounted(() => {
    if (props.autorun) {
      start()
    }
  })
</script>

<style module>
  .root {
    scroll-margin-top: 80px;
  }

  .form {
    display: grid;
    gap: 18px;

    @media (max-width: 600px) {
      gap: 14px;
    }
  }

  /* The rule of the chosen tactic in one line, with the way to its full essence. */
</style>
