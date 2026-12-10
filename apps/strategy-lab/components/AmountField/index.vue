<template>
  <div
    :class="$style.root"
    :data-bare="props.bare || undefined"
    :data-testid="props.testid"
  >
    <span
      v-if="!props.bare"
      class="text-body-strong-xs"
      :class="$style.label"
    >
      {{ props.label }}
    </span>
    <div
      :class="$style.box"
      :data-invalid="invalid || undefined"
    >
      <label :class="$style.entry">
        <span
          class="text-title-sm"
          :class="$style.symbol"
        >
          {{ symbol }}
        </span>
        <input
          ref="inputRef"
          type="text"
          inputmode="decimal"
          autocomplete="off"
          class="text-title-md"
          :class="$style.input"
          :value="text"
          data-allow-mismatch="attribute"
          :aria-label="props.label"
          :aria-invalid="invalid || undefined"
          :data-testid="`${props.testid}-input`"
          @focus="onFocus"
          @blur="commit"
          @input="onInput"
          @keydown.enter.prevent="submit"
        />
      </label>
      <div
        :class="$style.presets"
        role="radiogroup"
        :aria-label="t('Quick amounts')"
      >
        <button
          v-for="preset in presets"
          :key="preset.local"
          type="button"
          role="radio"
          class="text-body-strong-xs"
          :aria-checked="preset.active"
          :data-testid="`${props.testid}-preset`"
          @click="choose(preset.local)"
        >
          {{ formatNumber(preset.local, 2) }}
        </button>
      </div>
    </div>
    <span
      v-if="invalid"
      class="text-body-2xs"
      :class="$style.hint"
    >
      {{ t('From %s to %s', [money(toUsd(bounds.min)), money(toUsd(bounds.max))]) }}
    </span>
  </div>
</template>

<script setup lang="ts">
  // One money input for the forms: the visitor types any amount in their own currency or taps a round preset. The
  // model stays in USD like every simulation input; presets are the USD ladder rounded to round local amounts
  // (450 ₴, not 449.87 ₴).
  import { toRoundAmount } from '@/utils/format'

  const props = defineProps<{
    /** No visible label: the select around the field names it. */
    bare?: boolean
    label: string
    max: number
    min: number
    /** A preset was tapped or Enter pressed (`@done`), so a select around the field can close. */
    onDone?: () => void
    /** Preset amounts in USD. */
    presets: readonly number[]
    testid: string
  }>()

  const model = defineModel<number>({ required: true })
  const { t } = useLocale()
  const { formatNumber } = useMarket()
  const { code, money, symbol, toLocal, toUsd } = useCurrency()

  const inputRef = ref<HTMLInputElement>()
  const focused = ref(false)
  const draft = ref('')
  const invalid = ref(false)

  const local = computed(() => toLocal(model.value))
  // Limits as round local amounts: 45 ₴, not 44.99 ₴.
  const bounds = computed(() => ({
    max: toRoundAmount(toLocal(props.max)),
    min: toRoundAmount(toLocal(props.min)),
  }))
  const presets = computed(() =>
    props.presets.map((usd) => {
      const value = toRoundAmount(toLocal(usd))
      return { active: Math.abs(local.value - value) < 0.005, local: value }
    }),
  )
  const text = computed(() => (focused.value ? draft.value : formatNumber(local.value, 2)))

  // A new currency (or the first detection) turns $100 into 4498.7 ₴: snap to a round local amount. A form that
  // hydrates after the detection (below the fold, hydrateOnVisible) shows the local amount at once; the input is
  // marked data-allow-mismatch="attribute", as its prerendered value is in USD on purpose.
  watch(
    code,
    () => {
      if (model.value > 0) {
        model.value = toUsd(toRoundAmount(toLocal(model.value)))
      }
    },
    { immediate: true },
  )

  function choose(value: number): void {
    setLocal(value)
    draft.value = String(value)
    props.onDone?.()
  }

  function commit(): void {
    const value = parse(draft.value)
    if (focused.value && Number.isFinite(value) && value > 0) {
      setLocal(Math.min(bounds.value.max, Math.max(bounds.value.min, value)))
    }
    invalid.value = false
    focused.value = false
    inputRef.value?.blur()
  }

  function inRange(usd: number): boolean {
    const value = toLocal(usd)
    return value >= bounds.value.min - 1e-9 && value <= bounds.value.max + 1e-9
  }

  function onFocus(): void {
    draft.value = String(local.value)
    focused.value = true
  }

  function onInput(event: Event): void {
    draft.value = (event.target as HTMLInputElement).value
    const value = parse(draft.value)
    const valid = Number.isFinite(value) && value > 0 && inRange(toUsd(value))
    invalid.value = !valid && draft.value.trim() !== ''
    if (valid) {
      setLocal(value)
    }
  }

  function parse(value: string): number {
    return Number(value.replaceAll(/\s/g, '').replace(',', '.'))
  }

  function setLocal(value: number): void {
    model.value = toUsd(Math.round(value * 100) / 100)
    invalid.value = false
  }

  function submit(): void {
    commit()
    props.onDone?.()
  }
</script>

<style module>
  .root {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }

  .label {
    color: var(--lab-muted);
  }

  /* Inside a select the panel is the box. */
  .root[data-bare] .box {
    padding: 0;
    border-color: transparent;
    background: transparent;
    box-shadow: none;
  }

  .box {
    display: grid;
    gap: 4px;
    padding: 4px;
    border: 1px solid var(--lab-line-soft);
    border-radius: 18px;
    background: var(--lab-surface);
    transition:
      border-color 0.2s ease,
      box-shadow 0.2s ease;

    &:focus-within {
      border-color: color-mix(in srgb, var(--lab-accent) 55%, transparent);
      box-shadow: 0 0 0 4px color-mix(in srgb, var(--lab-accent) 12%, transparent);
    }

    &[data-invalid] {
      border-color: color-mix(in srgb, var(--lab-loss) 60%, transparent);
      box-shadow: 0 0 0 4px color-mix(in srgb, var(--lab-loss) 12%, transparent);
    }
  }

  .entry {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 48px;
    padding: 0 14px;
    border-radius: 14px;
    background: var(--lab-raised);
    cursor: text;
  }

  .symbol {
    color: var(--lab-accent);
  }

  .input {
    flex: 1;
    width: 100%;
    min-width: 0;
    background: transparent;
    color: var(--lab-text);
    font-variant-numeric: tabular-nums;

    /* The box already lights up on focus. */
    &:focus-visible {
      box-shadow: none;
      outline: none;
    }
  }

  .presets {
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    gap: 4px;

    button {
      min-width: 0;
      min-height: 34px;
      padding: 0 6px;
      overflow: hidden;
      border: 1px solid transparent;
      border-radius: 10px;
      color: var(--lab-muted);
      font-variant-numeric: tabular-nums;
      text-overflow: ellipsis;
      white-space: nowrap;
      cursor: pointer;
      transition:
        background 0.15s ease,
        border-color 0.15s ease,
        color 0.15s ease;

      &:hover {
        background: var(--lab-raised);
        color: var(--lab-text);
      }

      &[aria-checked='true'] {
        border-color: var(--lab-accent-line);
        background: var(--lab-accent-soft);
        color: var(--lab-accent);
      }
    }
  }

  .hint {
    color: var(--lab-loss);
  }
</style>
