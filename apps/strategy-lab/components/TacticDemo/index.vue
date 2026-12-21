<template>
  <div
    ref="rootRef"
    :class="$style.player"
    :data-testid="`${props.testid}-player`"
  >
    <p class="px-4 py-3 text-body-xs text-plain-750">
      {{ t('Scripted example. The sequence was chosen to end ahead.') }}
    </p>
    <div :class="$style.screen">
      <div :class="$style.screenTop">
        <span
          class="text-title-2xs"
          :class="$style.live"
        >
          <i aria-hidden="true"></i>
          {{ t('Demo · %s rounds of a ×2 bet', [ROUNDS]) }}
        </span>
        <div :class="$style.meters">
          <div
            :class="$style.meter"
            :data-final="isFinal || undefined"
          >
            <span class="text-body-2xs">{{ t('Balance') }}</span>
            <strong class="text-title-md">{{ money(frame.balance) }}</strong>
            <span
              v-if="frame.delta"
              :key="`delta-${props.tactic}-${step}`"
              class="text-body-strong-2xs"
              :class="$style.delta"
              :data-win="frame.delta > 0 || undefined"
            >
              {{ frame.delta > 0 ? '+' : '−' }}{{ money(Math.abs(frame.delta)) }}
            </span>
          </div>
          <div :class="$style.chipWrap">
            <span class="text-body-2xs">{{ step === 0 ? t('First bet') : t('Next bet') }}</span>
            <span
              :key="`chip-${props.tactic}-${frame.nextBet}`"
              class="text-title-sm"
              :class="$style.chip"
              :data-testid="`${props.testid}-bet`"
            >
              {{ money(frame.nextBet) }}
            </span>
          </div>
        </div>
      </div>

      <ol
        :class="$style.track"
        :aria-label="t('Rounds')"
      >
        <li
          v-for="(round, index) in rounds"
          :key="`${props.tactic}-${index}`"
          :class="$style.slot"
          :data-state="slotState(index)"
          :data-won="(index < frame.revealed && round.won) || undefined"
        >
          <span :class="$style.bar">
            <i :style="{ height: index < frame.revealed ? barHeight(round.bet) : '10%' }"></i>
          </span>
          <span
            class="text-body-strong-xs"
            :class="$style.token"
          >
            <BrickIcon
              v-if="index < frame.revealed"
              :name="round.won ? 'check' : 'close'"
              class="size-4"
            />
            <template v-else>{{ index + 1 }}</template>
          </span>
          <span
            class="text-body-2xs"
            :class="$style.stake"
          >
            {{ index < frame.revealed ? money(round.bet) : '·' }}
          </span>
        </li>
      </ol>

      <div
        :key="`bubble-${props.tactic}-${step}`"
        :class="$style.bubble"
        :style="{ '--pointer': frame.pointer }"
        :data-final="isFinal || undefined"
        aria-live="polite"
        :data-testid="`${props.testid}-caption`"
      >
        <span
          class="text-title-2xs"
          :class="$style.bubbleLabel"
        >
          {{ labels.strategy(props.tactic) }}
        </span>
        <strong class="text-body-strong-sm">{{ caption.title }}</strong>
        <strong
          v-if="isFinal"
          class="text-display-xs"
          :class="$style.result"
          :data-testid="`${props.testid}-result`"
        >
          +{{ money(profit) }}
        </strong>
        <span class="text-body-sm">{{ caption.text }}</span>
        <span
          v-if="caption.pill"
          class="text-body-strong-xs"
          :class="$style.pill"
        >
          {{ caption.pill }}
        </span>
      </div>
    </div>

    <div :class="$style.controls">
      <button
        type="button"
        :class="[$style.control, $style.controlMain]"
        :aria-label="playing ? t('Pause') : t('Play')"
        :data-testid="`${props.testid}-play`"
        @click="toggle"
      >
        <span
          v-if="playing"
          :class="$style.pause"
          aria-hidden="true"
        >
          <i></i>
          <i></i>
        </span>
        <BrickIcon
          v-else
          name="play-fill"
          class="size-5"
        />
      </button>
      <button
        type="button"
        :class="$style.control"
        :aria-label="t('Previous step')"
        :disabled="step === 0"
        @click="go(step - 1)"
      >
        <BrickIcon
          name="arrow-left"
          class="size-4"
        />
      </button>
      <button
        type="button"
        :class="$style.control"
        :aria-label="t('Next step')"
        :disabled="step === lastStep"
        :data-testid="`${props.testid}-next`"
        @click="go(step + 1)"
      >
        <BrickIcon
          name="arrow-right"
          class="size-4"
        />
      </button>
      <div :class="$style.segments">
        <button
          v-for="index in steps"
          :key="index"
          type="button"
          :class="$style.segment"
          :data-state="segmentState(index - 1)"
          :aria-label="t('Step %s', [index])"
          @click="go(index - 1)"
        >
          <span>
            <i
              :key="`fill-${props.tactic}-${step}-${running}`"
              :class="index - 1 === step && running && step < lastStep && $style.fillRun"
              :style="{ animationDuration: `${STEP_MS}ms` }"
            ></i>
          </span>
        </button>
      </div>
      <span
        class="text-body-2xs"
        :class="$style.counter"
      >
        {{ step + 1 }} / {{ steps }}
      </span>
      <button
        type="button"
        :class="$style.control"
        :aria-label="t('Replay')"
        @click="replay"
      >
        <BrickIcon
          name="refresh"
          class="size-4"
        />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
  // Demo of a betting system: 8 even-money rounds played step by step, a hint for every bet, like a short
  // video. The bets come from the strategy code the simulations use (utils/tactic-demo.ts). Plays on its own
  // while it is on screen; used by the strategy steps (LabTacticGuide) and the strategy sheet.
  import type { StrategyId } from '@/data/site'

  import { DEMO_BASE, DEMO_BUDGET, type GuideRound, playDemo } from '@/utils/tactic-demo'

  interface Caption {
    pill: string
    text: string
    title: string
  }

  const props = defineProps<{ tactic: StrategyId; testid: string }>()

  const BASE = DEMO_BASE
  const BUDGET = DEMO_BUDGET
  const ROUNDS = 8
  const STEP_MS = 2400

  const { t } = useLocale()
  const labels = useLabels()
  const { money } = useCurrency()

  const step = ref(0)
  const playing = ref(false)
  const visible = ref(false)
  const reducedMotion = ref(false)
  const rootRef = ref<HTMLElement>()

  const steps = ROUNDS + 2
  const lastStep = steps - 1
  const running = computed(() => playing.value && visible.value)
  const rounds = computed(() => playDemo(props.tactic))
  const maxBet = computed(() => Math.max(...rounds.value.map((round) => round.bet)))
  /** The last frame: the result of the run, shown big. Every demo script ends ahead (utils/tactic-demo.ts). */
  const isFinal = computed(() => step.value > ROUNDS)
  const profit = computed(() => (rounds.value.at(-1)?.balance ?? BUDGET) - BUDGET)

  /** What the screen shows at the current step. */
  const frame = computed(() => {
    const list = rounds.value
    const last = list[list.length - 1]
    if (step.value === 0) {
      return { balance: BUDGET, delta: 0, nextBet: list[0]?.bet ?? BASE, pointer: '50%', revealed: 0 }
    }
    if (step.value > ROUNDS) {
      return {
        balance: last?.balance ?? BUDGET,
        delta: 0,
        nextBet: last?.next ?? BASE,
        pointer: '50%',
        revealed: ROUNDS,
      }
    }
    const round = list[step.value - 1]
    return {
      balance: round?.balance ?? BUDGET,
      delta: round?.won ? round.bet : -(round?.bet ?? 0),
      nextBet: round?.next ?? BASE,
      pointer: `${((step.value - 0.5) / ROUNDS) * 100}%`,
      revealed: step.value,
    }
  })

  const caption = computed((): Caption => {
    const list = rounds.value
    if (step.value === 0) {
      return {
        pill: t('First bet: %s', [money(list[0]?.bet ?? BASE)]),
        text: t('Budget %s, one unit is %s. Every round is a bet that pays ×2 on a win.', [
          money(BUDGET),
          money(BASE),
        ]),
        title: t('Start'),
      }
    }
    if (step.value > ROUNDS) {
      return {
        pill: '',
        text: t('Balance %s → %s: the plan ended on a win.', [
          money(BUDGET),
          money(list[list.length - 1]?.balance ?? BUDGET),
        ]),
        title: t('Ahead after %s rounds', [ROUNDS]),
      }
    }
    const round = list[step.value - 1]
    if (!round) {
      return { pill: '', text: '', title: '' }
    }
    return {
      pill: t('Next bet: %s', [money(round.next)]),
      text: ruleText(props.tactic, round),
      title: round.won
        ? t('Round %s · won %s', [step.value, money(round.bet)])
        : t('Round %s · lost %s', [step.value, money(round.bet)]),
    }
  })

  let timer: ReturnType<typeof setTimeout> | undefined
  let observer: IntersectionObserver | undefined

  function barHeight(bet: number): string {
    return `${Math.max(12, (bet / maxBet.value) * 100)}%`
  }

  function go(index: number): void {
    step.value = Math.min(lastStep, Math.max(0, index))
  }

  function replay(): void {
    step.value = 0
    playing.value = true
  }

  /** The rule behind the next bet, in plain words. */
  function ruleText(tactic: StrategyId, round: GuideRound): string {
    const { bet, closes, next, won } = round
    switch (tactic) {
      case 'dalembert':
        if (!won) {
          return t('Lost → add one unit to the bet.')
        }
        return next < bet ? t('Won → take one unit off.') : t('Won → the bet is already one unit, it stays.')
      case 'fibonacci':
        return won ? t('Won → two steps back on the sequence.') : t('Lost → one step forward on 1, 1, 2, 3, 5, 8.')
      case 'flat':
        return t('The bet stays the same, win or lose.')
      case 'labouchere':
        if (!won) {
          return t('Lost → write the bet at the end of the line.')
        }
        return closes
          ? t('Line cleared → +10 units locked in, a new line 1-2-3-4 starts.')
          : t('Won → cross out the first and last numbers of the line.')
      case 'martingale':
        if (!won) {
          return t('Lost → double the bet.')
        }
        return bet > BASE
          ? t('Won → all losses are covered, back to the base bet.')
          : t('Won → stay on the base bet.')
      case 'one-three-two-six':
        if (!won) {
          return t('Lost → start again at 1 unit.')
        }
        return next === BASE
          ? t('Fourth win → run complete, start again at 1 unit.')
          : t('Won → next step of 1, 3, 2, 6.')
      case 'oscars-grind':
        if (closes) {
          return t('Cycle at +1 unit → start a new cycle with the base bet.')
        }
        if (!won) {
          return t('Lost → keep the same bet.')
        }
        return next > bet
          ? t('Won → add one unit to the bet.')
          : t('Won → keep the bet: it is enough to finish the cycle.')
      case 'paroli':
        if (!won) {
          return bet > BASE ? t('Lost → back to the base bet.') : t('Lost → stay on the base bet.')
        }
        return next > bet
          ? t('Won → let it ride: double the bet.')
          : t('Third win in a row → take the profit, back to the base bet.')
      // no default
    }
  }

  function schedule(): void {
    clearTimeout(timer)
    if (!running.value) {
      return
    }
    if (step.value >= lastStep) {
      playing.value = false
      return
    }
    timer = setTimeout(() => {
      step.value += 1
    }, STEP_MS)
  }

  function segmentState(index: number): 'active' | 'done' | 'todo' {
    if (index < step.value) {
      return 'done'
    }
    return index === step.value ? 'active' : 'todo'
  }

  function slotState(index: number): 'active' | 'done' | 'todo' {
    if (index >= frame.value.revealed) {
      return 'todo'
    }
    return index === step.value - 1 ? 'active' : 'done'
  }

  function toggle(): void {
    if (playing.value) {
      playing.value = false
      return
    }
    if (step.value >= lastStep) {
      step.value = 0
    }
    playing.value = true
  }

  watch([running, step], schedule)

  watch(
    () => props.tactic,
    () => {
      step.value = 0
      playing.value = !reducedMotion.value
    },
  )

  onMounted(() => {
    reducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    playing.value = !reducedMotion.value
    if (typeof IntersectionObserver === 'undefined' || !rootRef.value) {
      visible.value = true
      return
    }
    observer = new IntersectionObserver(
      ([entry]) => {
        visible.value = Boolean(entry?.isIntersecting)
      },
      { threshold: 0.45 },
    )
    observer.observe(rootRef.value)
  })

  onBeforeUnmount(() => {
    clearTimeout(timer)
    observer?.disconnect()
  })
</script>

<style module>
  .player {
    overflow: hidden;
    border: 1px solid var(--lab-line);
    border-radius: 24px;
    background: var(--lab-glass), var(--lab-surface);
    box-shadow: var(--lab-glass-edge);
  }

  .screen {
    display: grid;
    gap: 18px;
    padding: 20px 22px 22px;
    background:
      radial-gradient(120% 90% at 50% 0%, color-mix(in srgb, var(--lab-accent) 20%, transparent), transparent 60%),
      repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.025) 0 1px, transparent 1px 48px),
      linear-gradient(180deg, rgba(10, 11, 20, 0.55), rgba(10, 11, 20, 0.9));

    @media (max-width: 600px) {
      gap: 14px;
      padding: 16px 14px 18px;
    }
  }

  .screenTop {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
  }

  .live {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 5px 10px;
    border-radius: 999px;
    background: rgba(0, 0, 0, 0.35);
    color: var(--lab-muted);

    i {
      width: 8px;
      height: 8px;
      border-radius: 999px;
      background: var(--lab-accent);
      animation: blink 1.6s ease-in-out infinite;
    }
  }

  .meters {
    display: flex;
    align-items: stretch;
    gap: 12px;
  }

  .meter {
    position: relative;
    display: grid;
    align-content: center;
    min-width: 130px;
    padding: 8px 14px;
    border: 1px solid var(--lab-line-soft);
    border-radius: 16px;
    background: rgba(255, 255, 255, 0.04);
    color: var(--lab-muted);

    strong {
      color: var(--lab-text);
      font-variant-numeric: tabular-nums;
    }
  }

  .delta {
    position: absolute;
    top: -10px;
    right: 10px;
    padding: 1px 8px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.12);
    color: var(--lab-muted);
    font-variant-numeric: tabular-nums;
    animation: floatUp 1.8s ease forwards;
  }

  .delta[data-win] {
    background: var(--lab-raised);
    color: var(--lab-gain);
  }

  .chipWrap {
    display: grid;
    justify-items: center;
    gap: 4px;
    color: var(--lab-muted);
  }

  .chip {
    display: grid;
    place-items: center;
    min-width: 64px;
    height: 64px;
    padding: 0 12px;
    border-radius: 999px;
    background: var(--lab-accent-fill);
    color: var(--lab-ink);
    box-shadow:
      inset 0 0 0 3px rgba(255, 255, 255, 0.28),
      inset 0 0 0 6px rgba(27, 18, 0, 0.14),
      0 12px 28px -12px rgba(255, 180, 31, 0.7);
    font-variant-numeric: tabular-nums;
    animation: chipPop 0.55s cubic-bezier(0.3, 1.6, 0.5, 1);
  }

  .track {
    display: grid;
    grid-template-columns: repeat(8, minmax(0, 1fr));
    gap: 8px;

    @media (max-width: 600px) {
      gap: 4px;
    }
  }

  .slot {
    display: grid;
    justify-items: center;
    gap: 6px;
    min-width: 0;
  }

  .bar {
    display: flex;
    align-items: flex-end;
    width: 100%;
    height: 64px;
    padding: 0 18%;

    i {
      width: 100%;
      border-radius: 6px 6px 2px 2px;
      background: rgba(255, 255, 255, 0.07);
      transition:
        height 0.45s ease,
        background 0.3s ease;
    }

    @media (max-width: 600px) {
      height: 48px;
      padding: 0 10%;
    }
  }

  .slot[data-state='done'] .bar i,
  .slot[data-state='active'] .bar i {
    background: rgba(255, 255, 255, 0.24);
  }

  .slot[data-won] .bar i {
    background: var(--lab-accent);
  }

  .token {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border: 1px dashed var(--lab-line);
    border-radius: 12px;
    color: var(--lab-faint);
    transition:
      background 0.3s ease,
      border-color 0.3s ease,
      box-shadow 0.3s ease;

    @media (max-width: 600px) {
      width: 32px;
      height: 32px;
      border-radius: 10px;
    }
  }

  .slot[data-state='done'] .token,
  .slot[data-state='active'] .token {
    border-style: solid;
    border-color: rgba(255, 255, 255, 0.16);
    background: rgba(255, 255, 255, 0.06);
    color: var(--lab-muted);
  }

  .slot[data-won] .token {
    border-color: color-mix(in srgb, var(--lab-accent) 60%, transparent);
    background: var(--lab-accent-soft);
    color: var(--lab-accent);
  }

  .slot[data-state='active'] .token {
    box-shadow: 0 0 0 4px var(--lab-accent-soft);
    animation: tokenIn 0.5s ease;
  }

  .stake {
    overflow: hidden;
    max-width: 100%;
    color: var(--lab-muted);
    text-overflow: ellipsis;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  .bubble {
    --pointer: 50%;

    position: relative;
    display: grid;
    align-content: start;
    gap: 4px;
    min-height: 136px;
    margin-top: 6px;
    padding: 14px 16px;
    border-radius: 16px;
    background: var(--lab-surface-2);
    color: var(--lab-muted);
    box-shadow:
      inset 0 0 0 1px var(--lab-accent-line),
      0 18px 40px -18px rgba(0, 0, 0, 0.9);
    animation: bubbleIn 0.35s ease;

    &::before {
      position: absolute;
      top: 0;
      left: clamp(20px, var(--pointer), calc(100% - 20px));
      width: 14px;
      height: 14px;
      border-top: 1px solid var(--lab-accent-line);
      border-left: 1px solid var(--lab-accent-line);
      border-radius: 3px 0 0;
      background: var(--lab-surface-2);
      content: '';
      transform: translate(-50%, -50%) rotate(45deg);
      transition: left 0.35s ease;
    }

    strong {
      color: var(--lab-text);
    }
  }

  /* The result of the run: gold frame, the gain in big green numbers. */
  .bubble[data-final] {
    background: color-mix(in srgb, var(--lab-accent) 14%, var(--lab-surface-2));
    box-shadow:
      inset 0 0 0 2px var(--lab-accent),
      0 18px 40px -18px rgba(0, 0, 0, 0.9);

    &::before {
      border-color: var(--lab-accent);
      background: color-mix(in srgb, var(--lab-accent) 14%, var(--lab-surface-2));
    }
  }

  .bubble .result {
    color: var(--lab-gain);
    font-variant-numeric: tabular-nums;
  }

  .meter[data-final] {
    border-color: var(--lab-accent-line);

    strong {
      color: var(--lab-gain);
    }
  }

  .bubbleLabel {
    color: var(--lab-accent);
  }

  .pill {
    width: fit-content;
    margin-top: 4px;
    padding: 3px 10px;
    border-radius: 999px;
    background: var(--lab-high);
    color: var(--lab-text);
  }

  .controls {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 14px;
    border-top: 1px solid var(--lab-line-soft);
    background: rgba(0, 0, 0, 0.2);

    @media (max-width: 600px) {
      flex-wrap: wrap;
    }
  }

  .control {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: var(--lab-raised);
    color: var(--lab-text);
    cursor: pointer;
    transition:
      background 0.2s ease,
      opacity 0.2s ease;

    &:hover:not(:disabled) {
      background: rgba(255, 255, 255, 0.12);
    }

    &:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }
  }

  .controlMain {
    width: 44px;
    height: 44px;
    border-radius: 999px;
    background: var(--lab-accent-fill);
    color: var(--lab-ink);

    &:hover:not(:disabled) {
      background: var(--lab-accent-fill);
      filter: brightness(1.1);
    }
  }

  .pause {
    display: flex;
    gap: 4px;

    i {
      width: 4px;
      height: 14px;
      border-radius: 2px;
      background: currentcolor;
    }
  }

  .segments {
    display: grid;
    flex: 1;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    gap: 4px;
    min-width: 120px;

    @media (max-width: 600px) {
      order: 10;
      flex-basis: 100%;
    }
  }

  .segment {
    display: flex;
    align-items: center;
    height: 20px;
    cursor: pointer;

    span {
      position: relative;
      overflow: hidden;
      width: 100%;
      height: 4px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.12);
    }

    i {
      display: block;
      width: 0;
      height: 100%;
      border-radius: inherit;
      background: var(--lab-accent);
    }

    &:hover span {
      background: rgba(255, 255, 255, 0.2);
    }
  }

  .segment[data-state='done'] i,
  .segment[data-state='active'] i {
    width: 100%;
  }

  .segment[data-state='active'] i.fillRun {
    animation: segmentFill linear forwards;
  }

  .counter {
    flex-shrink: 0;
    min-width: 44px;
    color: var(--lab-faint);
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  @keyframes blink {
    50% {
      opacity: 0.25;
    }
  }

  @keyframes floatUp {
    0% {
      opacity: 0;
      transform: translateY(6px);
    }

    15%,
    70% {
      opacity: 1;
      transform: translateY(0);
    }

    100% {
      opacity: 0;
      transform: translateY(-10px);
    }
  }

  @keyframes chipPop {
    from {
      opacity: 0.4;
      transform: scale(0.6) rotate(-24deg);
    }

    to {
      opacity: 1;
      transform: none;
    }
  }

  @keyframes tokenIn {
    from {
      transform: rotateY(90deg) scale(0.8);
    }

    to {
      transform: none;
    }
  }

  @keyframes bubbleIn {
    from {
      opacity: 0;
      transform: translateY(6px);
    }

    to {
      opacity: 1;
      transform: none;
    }
  }

  @keyframes segmentFill {
    from {
      width: 0;
    }

    to {
      width: 100%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .live i,
    .delta,
    .chip,
    .bubble,
    .slot[data-state='active'] .token,
    .segment[data-state='active'] i.fillRun {
      animation: none;
    }
  }
</style>
