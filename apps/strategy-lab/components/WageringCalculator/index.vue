<template>
  <section
    class="flex flex-col gap-6 rounded-4xl border border-white/6 p-6 mb:gap-5 mb:p-4"
    :class="[fx.surface]"
    data-testid="wagering-calculator"
  >
    <div class="grid grid-cols-4 gap-3 tb:grid-cols-2">
      <LabNumberField
        v-model="fields.bonus"
        :label="t('Bonus')"
        :prefix="symbol"
        :min="toLocal(1)"
        :max="toLocal(100000000)"
        :step="niceStep(10)"
        testid="wagering-calculator-bonus"
      />
      <LabNumberField
        v-model="fields.deposit"
        :label="t('Deposit')"
        :prefix="symbol"
        :min="0"
        :max="toLocal(100000000)"
        :step="niceStep(10)"
        testid="wagering-calculator-deposit"
      />
      <LabNumberField
        v-model="form.multiplier"
        :label="t('Wagering requirement')"
        suffix="×"
        :min="1"
        :max="200"
        testid="wagering-calculator-multiplier"
      />
      <LabNumberField
        v-model="fields.bet"
        :label="t('Bet per spin')"
        :prefix="symbol"
        :min="toLocal(0.1)"
        :step="niceStep(0.1)"
        testid="wagering-calculator-bet"
      />
      <LabNumberField
        v-model="form.rtp"
        :label="t('Slot RTP')"
        suffix="%"
        :min="80"
        :max="99.5"
        :step="0.1"
        testid="wagering-calculator-rtp"
      />
      <LabNumberField
        v-model="form.contribution"
        :label="copy.contribution"
        suffix="%"
        :min="1"
        :max="100"
        testid="wagering-calculator-contribution"
      />
      <LabChoiceChips
        v-model="form.base"
        class="col-span-2"
        :label="t('Wagering counts on')"
        :options="baseOptions"
        testid="wagering-calculator-base"
      />
      <LabChoiceChips
        v-model="form.volatility"
        class="col-span-2"
        :label="t('Volatility')"
        :options="volatilityOptions"
        testid="wagering-calculator-volatility"
      />
    </div>

    <LabStatTiles
      :items="formulaItems"
      testid="wagering-calculator-formula"
    />

    <div class="flex flex-col gap-2">
      <button
        type="button"
        class="lab-btn lab-btn--wide"
        :disabled="isRunning || tooLong"
        data-testid="wagering-calculator-run"
        @click="simulate"
      >
        <BrickIcon
          :name="isRunning ? 'spinner' : 'play-fill'"
          class="size-5"
          :class="isRunning && 'animate-spin'"
        />
        {{ t('Simulate %s players', [formatNumber(SESSIONS, locale)]) }}
      </button>
      <span class="text-center text-body-xs text-plain-650">
        {{ t('Model slot with the chosen RTP and volatility, not a specific game.') }}
      </span>
    </div>

    <LabStatTiles
      v-if="current"
      :items="simulationItems"
      testid="wagering-calculator-simulation"
    />
    <p
      v-else
      class="text-body-sm text-plain-750"
      role="status"
    >
      {{ tooLong ? copy.limit : copy.update }}
    </p>
  </section>
</template>

<script setup lang="ts">
  import type { PageContent } from '@/composables/page-content'

  import fx from '@/assets/css/fx.module.css'
  import { formatNumber, formatPercent } from '@/utils/format'
  import {
    simulateWagering,
    type Volatility,
    type WageringResult,
    wageringSpins,
    wageringTurnover,
  } from '@/utils/sim/slot'

  defineProps<{ copy: NonNullable<PageContent['wager']> }>()
  const SESSIONS = 1000
  const SEED = 20261209

  const { locale, t } = useLocale()
  const { code, money, niceStep, signedMoney, symbol, toLocal, useMoneyFields } = useCurrency()
  const { trackOnce } = useAnalytics()

  const form = ref({
    base: 'bonus' as 'bonus' | 'both',
    bet: 1,
    bonus: 100,
    contribution: 100,
    deposit: 100,
    multiplier: 35,
    rtp: 96,
    volatility: 'medium' as Volatility,
  })
  const fields = useMoneyFields(form, ['bonus', 'deposit', 'bet'])

  const baseOptions = computed<{ label: string; value: 'bonus' | 'both' }[]>(() => [
    { label: t('Bonus only'), value: 'bonus' },
    { label: t('Bonus + deposit'), value: 'both' },
  ])

  const volatilityOptions = computed<{ label: string; value: Volatility }[]>(() => [
    { label: t('Low'), value: 'low' },
    { label: t('Medium'), value: 'medium' },
    { label: t('High'), value: 'high' },
  ])

  const turnover = computed(() => wageringTurnover(form.value))
  const spins = computed(() => wageringSpins(turnover.value, form.value.bet))
  const tooLong = computed(() => spins.value > 50000)
  const expectedLoss = computed(() => turnover.value * (1 - form.value.rtp / 100))
  const bonusValue = computed(() => form.value.bonus - expectedLoss.value)

  const formulaItems = computed(() => [
    { label: t('Total to wager'), value: money(turnover.value) },
    { label: t('Spins needed'), value: formatNumber(spins.value, locale.value) },
    {
      label: t('Expected loss while wagering'),
      tone: 'danger' as const,
      value: money(expectedLoss.value),
    },
    {
      label: t('Expected bonus value'),
      tone: bonusValue.value < 0 ? ('danger' as const) : ('win' as const),
      value: signedMoney(bonusValue.value),
    },
  ])

  const isRunning = ref(false)
  // Cache only the initial SSR run. Each visit owns its inputs and any later simulations.
  const initial = useState('wagering-initial', () => ({
    result: runWith(form.value),
    settings: { ...form.value },
  }))
  const result = shallowRef(initial.value.result)
  const simulated = shallowRef(initial.value.settings)
  const current = computed(() =>
    (Object.keys(simulated.value) as (keyof typeof form.value)[]).every(
      (key) => form.value[key] === simulated.value[key],
    ),
  )

  // Currency detection can round individual amounts after hydration.
  // Refresh only a previously current result, preserving unapplied edits.
  watch(
    code,
    () => {
      if (!current.value || isRunning.value) {
        return
      }
      nextTick(() => {
        if (!current.value && !tooLong.value) {
          result.value = runWith(form.value)
          simulated.value = { ...form.value }
        }
      })
    },
    { flush: 'sync' },
  )

  function runWith(values: typeof form.value): WageringResult {
    return simulateWagering({
      bet: values.bet,
      rtp: values.rtp / 100,
      seed: SEED,
      sessions: SESSIONS,
      startBalance: values.bonus + values.deposit,
      turnover: wageringTurnover(values),
      volatility: values.volatility,
    })
  }

  function simulate(): void {
    if (tooLong.value || isRunning.value) {
      return
    }
    const settings = { ...form.value }
    isRunning.value = true
    trackOnce({ calculator: 'wagering', event: 'calculator_use' }, 'wagering')
    // Let the button show its loading state before the main thread is busy.
    setTimeout(() => {
      result.value = runWith(settings)
      simulated.value = settings
      isRunning.value = false
    }, 30)
  }

  const simulationItems = computed(() => [
    {
      label: t('Finished wagering'),
      tone: 'win' as const,
      value: formatPercent(result.value.completedShare, locale.value),
    },
    {
      label: t('Busted before the end'),
      tone: 'danger' as const,
      value: formatPercent(1 - result.value.completedShare, locale.value),
    },
    { label: t('Average cash left per player'), value: money(result.value.meanCashout) },
    { label: t('Money put in'), value: money(form.value.deposit) },
  ])
</script>
