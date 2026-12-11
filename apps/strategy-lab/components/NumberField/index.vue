<template>
  <label class="flex min-w-0 flex-col gap-2">
    <span class="text-body-strong-xs text-plain-750">{{ props.label }}</span>
    <span
      class="group flex h-12 items-center gap-2 rounded-2xl border border-white/8 bg-white/5 pr-1.5 pl-4 transition-colors focus-within:border-main-500/70 hover:bg-white/8"
    >
      <span
        v-if="props.prefix"
        class="text-body-strong-sm text-plain-650"
      >
        {{ props.prefix }}
      </span>
      <input
        type="number"
        :inputmode="props.integer ? 'numeric' : 'decimal'"
        class="w-full min-w-0 bg-transparent text-body-strong-md text-plain-950 tabular-nums"
        :class="$style.input"
        :min="props.min"
        :max="props.max"
        :step="props.integer ? 1 : 'any'"
        :value="model"
        :aria-label="props.label"
        :data-testid="props.testid"
        @change="onChange"
      />
      <span
        v-if="props.suffix"
        class="text-body-strong-sm text-plain-650"
      >
        {{ props.suffix }}
      </span>
      <span class="flex shrink-0 gap-1">
        <button
          type="button"
          class="grid size-8 cursor-pointer place-items-center rounded-lg text-plain-700 transition-colors hover:bg-white/6 hover:text-plain-950"
          :aria-label="t('Decrease')"
          @click.prevent="nudge(-1)"
        >
          <BrickIcon
            name="minus"
            class="size-3.5"
          />
        </button>
        <button
          type="button"
          class="grid size-8 cursor-pointer place-items-center rounded-lg text-plain-700 transition-colors hover:bg-white/6 hover:text-plain-950"
          :aria-label="t('Increase')"
          @click.prevent="nudge(1)"
        >
          <BrickIcon
            name="plus"
            class="size-3.5"
          />
        </button>
      </span>
    </span>
    <span
      v-if="props.hint"
      class="text-body-2xs text-plain-650"
    >
      {{ props.hint }}
    </span>
  </label>
</template>

<script setup lang="ts">
  const props = withDefaults(
    defineProps<{
      hint?: string
      /** Whole numbers only (counts such as mines, tiles, rounds): a typed 2.5 becomes 3. */
      integer?: boolean
      label: string
      max?: number
      min?: number
      prefix?: string
      step?: number
      suffix?: string
      testid: string
    }>(),
    {
      hint: '',
      integer: false,
      max: Number.MAX_SAFE_INTEGER,
      min: 0,
      prefix: '',
      step: 1,
      suffix: '',
    },
  )

  const { t } = useLocale()

  const model = defineModel<number>({ required: true })

  function clamp(value: number): number {
    const next = Math.min(props.max, Math.max(props.min, value))

    return props.integer ? Math.round(next) : next
  }

  function nudge(direction: -1 | 1): void {
    const decimals = (String(props.step).split('.')[1] ?? '').length
    model.value = clamp(Number((model.value + direction * props.step).toFixed(decimals)))
  }

  function onChange(event: Event): void {
    const input = event.target as HTMLInputElement
    const value = Number(input.value)
    const next = Number.isFinite(value) ? clamp(value) : model.value

    model.value = next
    input.value = String(next)
  }
</script>

<style module>
  .input {
    appearance: textfield;

    &::-webkit-inner-spin-button,
    &::-webkit-outer-spin-button {
      margin: 0;
      appearance: none;
    }
  }
</style>
