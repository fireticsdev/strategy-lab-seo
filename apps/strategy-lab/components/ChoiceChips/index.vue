<template>
  <div :class="$style.root">
    <span
      v-if="props.label"
      class="text-body-strong-xs"
      :class="$style.label"
    >
      {{ props.label }}
    </span>
    <div
      ref="trackRef"
      :class="$style.track"
      :data-many="props.options.length > 4 || undefined"
      role="radiogroup"
      :aria-label="props.label || undefined"
      :data-testid="props.testid"
    >
      <button
        v-for="option in props.options"
        :key="String(option.value)"
        type="button"
        role="radio"
        :aria-checked="option.value === model"
        class="text-body-strong-xs"
        @click="model = option.value"
      >
        <BrickIcon
          v-if="option.icon"
          :name="option.icon"
          class="size-4"
        />
        {{ option.label }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts" generic="T extends number | string">
  const props = withDefaults(
    defineProps<{
      label?: string
      options: { icon?: IconName; label: string; value: T }[]
      testid: string
    }>(),
    {
      label: '',
    },
  )

  const model = defineModel<T>({ required: true })
  const trackRef = ref<HTMLElement>()

  // On one scrollable line the chosen option is brought to the middle of the line: on load (a choice from the
  // address or another block) and after every change. Only the line scrolls, never the page.
  function reveal(behavior: ScrollBehavior): void {
    const track = trackRef.value
    const active = track?.querySelector<HTMLElement>('[aria-checked="true"]')
    if (!track || !active || track.scrollWidth <= track.clientWidth) {
      return
    }
    const left = active.offsetLeft - (track.clientWidth - active.offsetWidth) / 2
    track.scrollTo({ behavior, left: Math.max(0, left) })
  }

  onMounted(() => reveal('instant'))
  watch(model, () => nextTick(() => reveal('smooth')))
</script>

<style module>
  /* One segmented control for every choice of the site; the chosen option is gold, like the amount presets. A long
     set (more than four options) is one scrollable line on mobile instead of several wrapped rows. */
  .root {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }

  .label {
    color: var(--lab-muted);
  }

  .track {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 4px;
    border-radius: 16px;
    background: var(--lab-surface);

    button {
      display: flex;
      flex: 1;
      align-items: center;
      justify-content: center;
      gap: 6px;
      min-height: 36px;
      padding: 0 12px;
      border: 1px solid transparent;
      border-radius: 12px;
      color: var(--lab-muted);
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

    @media (max-width: 600px) {
      &[data-many] {
        flex-wrap: nowrap;
        overflow-x: auto;
        overscroll-behavior-x: contain;
        scroll-snap-type: x proximity;
        scrollbar-width: none;
        mask-image: linear-gradient(90deg, #000000 85%, transparent);

        &::-webkit-scrollbar {
          display: none;
        }

        button {
          flex: none;
          scroll-snap-align: start;
        }
      }
    }
  }
</style>
