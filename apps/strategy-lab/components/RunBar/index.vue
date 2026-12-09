<template>
  <div :class="$style.root">
    <div :class="$style.bar">
      <div :class="$style.fields">
        <slot />
      </div>
      <button
        type="submit"
        :class="$style.run"
        :data-testid="props.testid"
      >
        <BrickIcon
          name="sparkles"
          class="size-5"
        />
        <span :class="$style.text">
          <span class="text-title-sm">{{ props.label }}</span>
          <span
            class="text-body-2xs"
            :class="$style.hint"
          >
            {{ props.hint }}
          </span>
        </span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
  // The last line of a lab form: its selects (budget, goal…) and the gold run button with how long the run takes.
  // One line when the form is wide; on a narrow form the button goes under the selects at full width.
  const props = defineProps<{
    hint: string
    label: string
    testid: string
  }>()
</script>

<style module>
  .root {
    min-width: 0;
    container-type: inline-size;
  }

  .bar {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: stretch;
    gap: 12px;

    @container (max-width: 720px) {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .fields {
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    gap: 12px;

    @container (max-width: 480px) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      grid-auto-flow: row;
      gap: 10px;

      > :nth-child(3):last-child {
        grid-column: 1 / -1;
      }
    }
  }

  .run {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    min-height: 60px;
    padding: 0 28px;
    border-radius: 16px;
    background: var(--lab-accent-fill);
    color: var(--lab-ink);
    box-shadow: none;
    transition: transform 0.15s ease;

    &:hover {
      transform: translateY(-1px);
    }
  }

  .text {
    display: grid;
    text-align: left;
  }

  .hint {
    opacity: 0.7;
  }

  @media (prefers-reduced-motion: reduce) {
    .run {
      transition: none;
    }
  }
</style>
