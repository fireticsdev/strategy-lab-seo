<template>
  <div class="flex min-w-0 flex-col items-start gap-2">
    <button
      class="lab-btn lab-btn--ghost lab-btn--sm"
      type="button"
      data-testid="copy-source"
      :disabled="busy"
      @click="copy"
    >
      <BrickIcon
        name="share"
        class="size-4"
        aria-hidden="true"
      />
      <span aria-live="polite">{{ copied ? labels.done : labels.action }}</span>
    </button>
    <label
      v-if="manual"
      class="flex w-full flex-col gap-2 text-body-sm"
    >
      {{ labels.manual }}
      <textarea
        readonly
        class="w-full rounded-xl border border-white/15 bg-white/5 p-3 text-body-sm"
        rows="5"
        :value="text"
        @focus="select"
      ></textarea>
    </label>
  </div>
</template>

<script setup lang="ts">
  import type { SourceLabels } from '@/composables/page-content'

  const props = defineProps<{ labels: SourceLabels; text: string }>()
  const { track } = useAnalytics()
  const copied = ref(false)
  const manual = ref(false)
  const busy = ref(false)
  let timer: ReturnType<typeof setTimeout> | undefined

  function reset(): void {
    clearTimeout(timer)
    copied.value = false
    manual.value = false
  }

  function select(event: FocusEvent): void {
    if (event.target instanceof HTMLTextAreaElement) {
      event.target.select()
    }
  }

  watch(() => props.text, reset)
  onBeforeUnmount(reset)

  async function copy(): Promise<void> {
    const value = props.text
    reset()
    busy.value = true
    try {
      await navigator.clipboard.writeText(value)
      track({ event: 'source_copy' })
      if (props.text === value) {
        copied.value = true
        timer = setTimeout(reset, 2500)
      }
    } catch {
      manual.value = props.text === value
    } finally {
      busy.value = false
    }
  }
</script>
