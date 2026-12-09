<template>
  <button
    type="button"
    :class="$style.root"
    :data-labelled="$slots.default ? '' : undefined"
    :aria-label="t('How %s works', [labels.strategy(props.tactic)])"
    :title="t('How %s works', [labels.strategy(props.tactic)])"
    :data-testid="`tactic-info-${props.tactic}`"
    @click.stop.prevent="sheet.open(props.tactic)"
  >
    <BrickIcon
      name="info-fill"
      class="size-4"
    />
    <span
      v-if="$slots.default"
      class="text-body-strong-xs"
    >
      <slot />
    </span>
  </button>
</template>

<script setup lang="ts">
  // The way to the essence of a betting system, put next to its name everywhere: a round info button, or a pill
  // with a label when the slot has text. Opens the strategy sheet (components/TacticSheet).
  import type { StrategyId } from '@/data/site'

  const props = defineProps<{ tactic: StrategyId }>()

  const { t } = useLocale()
  const labels = useLabels()
  const sheet = useTacticSheet()
</script>

<style module>
  .root {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    gap: 6px;
    width: 28px;
    height: 28px;
    border-radius: 999px;
    background: var(--lab-raised);
    color: var(--lab-muted);
    cursor: pointer;
    transition:
      background 0.15s ease,
      color 0.15s ease;

    &:hover {
      background: var(--lab-accent-soft);
      color: var(--lab-accent);
    }

    &[data-labelled] {
      width: auto;
      height: 32px;
      padding: 0 12px 0 8px;
      color: var(--lab-text);
      white-space: nowrap;

      svg {
        color: var(--lab-accent);
      }
    }
  }
</style>
