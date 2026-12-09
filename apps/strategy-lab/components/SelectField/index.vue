<template>
  <div
    ref="rootRef"
    :class="$style.root"
    :data-testid="props.testid"
    @keydown.esc="close"
  >
    <button
      type="button"
      :class="$style.field"
      :aria-expanded="isOpen"
      aria-haspopup="dialog"
      :data-testid="`${props.testid}-toggle`"
      @click="toggle"
    >
      <span :class="$style.text">
        <span
          class="text-body-2xs"
          :class="$style.label"
        >
          {{ props.label }}
        </span>
        <span class="truncate text-title-sm">{{ shownValue }}</span>
      </span>
      <BrickIcon
        name="chevron-down"
        class="size-5"
        :class="$style.chevron"
      />
    </button>

    <dialog
      ref="dialogRef"
      :class="$style.panel"
      :aria-label="props.label"
      @close="onClosed"
      @click.self="close"
    >
      <div :class="$style.body">
        <header :class="$style.sheetHead">
          <span class="text-title-md">{{ props.label }}</span>
          <button
            type="button"
            :class="$style.close"
            :aria-label="t('Close')"
            @click="close"
          >
            <BrickIcon
              name="close"
              class="size-5"
            />
          </button>
        </header>
        <div
          v-if="props.options"
          :class="$style.options"
          role="radiogroup"
          :aria-label="props.label"
        >
          <button
            v-for="option in props.options"
            :key="String(option.value)"
            type="button"
            role="radio"
            :aria-checked="option.value === model"
            class="text-body-strong-sm"
            :class="$style.option"
            :data-testid="`${props.testid}-option`"
            @click="pick(option.value)"
          >
            {{ option.label }}
            <BrickIcon
              v-if="option.value === model"
              name="check"
              class="size-4"
            />
          </button>
        </div>
        <slot
          v-else
          :close="close"
        />
      </div>
    </dialog>
  </div>
</template>

<script setup lang="ts" generic="T extends number | string">
  // A select of the lab forms: a field with its name and value. On desktop the choices drop under the field; on
  // phones they open as a bottom sheet over a dimmed page. Either a list of options (v-model) or custom content in
  // the default slot (the budget presets and a typed amount), which gets `close`.
  const props = defineProps<{
    label: string
    options?: { label: string; value: T }[]
    testid: string
    /** Shown in the field when the content is a slot. */
    value?: string
  }>()
  /** The chosen option, or the value the slot content edits. */
  const model = defineModel<T>({ required: true })

  const PHONE_QUERY = '(max-width: 600px)'
  const { t } = useLocale()
  const rootRef = ref<HTMLElement>()
  const dialogRef = ref<HTMLDialogElement>()
  const isOpen = ref(false)

  const shownValue = computed(
    () => props.value ?? props.options?.find((option) => option.value === model.value)?.label ?? '',
  )

  function close(): void {
    dialogRef.value?.close()
    onClosed()
  }

  function onClosed(): void {
    document.removeEventListener('pointerdown', onOutside)
    isOpen.value = false
  }

  function onOutside(event: PointerEvent): void {
    if (event.target instanceof Node && !rootRef.value?.contains(event.target)) {
      close()
    }
  }

  function open(): void {
    const dialog = dialogRef.value
    if (!dialog) {
      return
    }
    if (window.matchMedia(PHONE_QUERY).matches) {
      dialog.showModal()
    } else {
      dialog.show()
      document.addEventListener('pointerdown', onOutside)
    }
    isOpen.value = true
  }

  function pick(value: T): void {
    model.value = value
    close()
  }

  function toggle(): void {
    if (isOpen.value) {
      close()
    } else {
      open()
    }
  }

  onBeforeUnmount(() => document.removeEventListener('pointerdown', onOutside))
</script>

<style module>
  .root {
    position: relative;
    min-width: 0;
  }

  .field {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    min-height: 60px;
    padding: 0 14px 0 16px;
    border: 1px solid var(--lab-line-soft);
    border-radius: 16px;
    background: var(--lab-surface);
    color: var(--lab-text);
    text-align: left;
    cursor: pointer;
    transition:
      background 0.15s ease,
      border-color 0.15s ease;

    &:hover {
      background: var(--lab-surface-2);
    }

    &[aria-expanded='true'] {
      border-color: var(--lab-accent-line);
    }

    &[aria-expanded='true'] .chevron {
      transform: rotate(180deg);
    }
  }

  .text {
    display: grid;
    gap: 2px;
    min-width: 0;
  }

  .label {
    color: var(--lab-muted);
  }

  .chevron {
    flex: none;
    color: var(--lab-accent);
    transition: transform 0.2s ease;
  }

  /* Desktop: a dropdown under the field (dialog.show()). */
  .panel {
    position: absolute;
    z-index: 30;
    top: calc(100% + 6px);
    left: 0;
    width: max(100%, 340px);
    max-width: calc(100vw - 32px);
    margin: 0;
    padding: 0;
    border: 1px solid var(--lab-line);
    border-radius: 16px;
    background: var(--lab-surface-2);
    box-shadow: 0 24px 48px -16px rgba(0, 0, 0, 0.8);
    color: var(--lab-text);

    &[open] {
      animation: dropIn 0.16s ease-out;
    }
  }

  .body {
    padding: 6px;
  }

  /* Phones: a bottom sheet over a dimmed page (dialog.showModal()). */
  .panel:modal {
    position: fixed;
    inset: auto 0 0;
    width: 100%;
    max-width: 100%;
    max-height: 85dvh;
    border: 0;
    border-top: 1px solid var(--lab-line);
    border-radius: 24px 24px 0 0;
    overflow-y: auto;

    .body {
      padding: 8px 16px calc(20px + env(safe-area-inset-bottom));
    }

    &::backdrop {
      background: rgba(5, 6, 10, 0.7);
      backdrop-filter: blur(4px);
    }

    &[open] {
      animation: sheetIn 0.22s ease-out;
    }
  }

  .sheetHead {
    display: none;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 8px 0 12px;

    .panel:modal & {
      display: flex;
    }
  }

  .close {
    display: grid;
    width: 40px;
    height: 40px;
    place-items: center;
    border: 1px solid var(--lab-line);
    border-radius: 12px;
    cursor: pointer;
  }

  .options {
    display: grid;
    gap: 2px;
  }

  .option {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 48px;
    padding: 0 14px;
    border-radius: 12px;
    color: var(--lab-text);
    text-align: left;
    cursor: pointer;

    &:hover {
      background: var(--lab-raised);
    }

    &[aria-checked='true'] {
      background: var(--lab-accent-soft);
      color: var(--lab-accent);
    }
  }

  @keyframes dropIn {
    from {
      opacity: 0;
      transform: translateY(-4px);
    }
  }

  @keyframes sheetIn {
    from {
      transform: translateY(100%);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .panel[open] {
      animation: none;
    }
  }
</style>
