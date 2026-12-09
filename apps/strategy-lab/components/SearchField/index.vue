<template>
  <label
    :class="$style.root"
    :data-size="props.size"
  >
    <BrickIcon
      name="search"
      class="size-5"
    />
    <input
      ref="inputRef"
      v-model="model"
      type="search"
      class="text-body-md"
      :placeholder="props.placeholder"
      :aria-label="props.label ?? props.placeholder"
      autocomplete="off"
      enterkeyhint="search"
      :data-testid="props.testid"
      @keydown.enter.prevent="props.onEnter?.()"
    />
    <button
      v-if="model"
      type="button"
      :class="$style.clear"
      :aria-label="t('Clear')"
      @click.prevent="clear"
    >
      <BrickIcon
        name="close"
        class="size-4"
      />
    </button>
  </label>
</template>

<script setup lang="ts">
  // The search field of the lab: a sunken well with a gold edge and a gold icon, a clear button once something is
  // typed. Used by the catalogue and the game finder.
  const props = withDefaults(
    defineProps<{
      label?: string
      /** Called on Enter, e.g. to pick the first result. */
      onEnter?: () => void
      placeholder: string
      size?: 'lg' | 'md'
      testid?: string
    }>(),
    { label: undefined, onEnter: undefined, size: 'md', testid: undefined },
  )
  const model = defineModel<string>({ required: true })
  const { t } = useLocale()
  const inputRef = ref<HTMLInputElement>()

  function clear(): void {
    model.value = ''
    inputRef.value?.focus()
  }

  defineExpose({ focus: () => inputRef.value?.focus() })
</script>

<style module>
  .root {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    min-height: 52px;
    padding: 0 8px 0 16px;
    border: 1px solid var(--lab-line);
    border-radius: 14px;
    background: var(--lab-sunken);
    color: var(--lab-accent);
    cursor: text;
    transition:
      border-color 0.15s ease,
      box-shadow 0.15s ease;

    &:hover {
      border-color: var(--lab-accent-line);
    }

    &:focus-within {
      border-color: var(--lab-accent-line);
      box-shadow: 0 0 0 3px var(--lab-accent-soft);
    }

    &[data-size='lg'] {
      min-height: 56px;
    }

    input {
      flex: 1;
      width: 100%;
      min-width: 0;
      background: transparent;
      color: var(--lab-text);

      &:focus-visible {
        box-shadow: none;
      }

      &::placeholder {
        color: var(--lab-faint);
      }

      &::-webkit-search-cancel-button {
        display: none;
      }
    }
  }

  .clear {
    display: grid;
    flex: none;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 10px;
    color: var(--lab-muted);
    cursor: pointer;

    &:hover {
      background: var(--lab-raised);
      color: var(--lab-text);
    }
  }
</style>
