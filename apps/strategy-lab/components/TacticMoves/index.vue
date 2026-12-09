<template>
  <div
    :class="$style.root"
    :data-compact="props.compact || props.dense || undefined"
    :data-dense="props.dense || undefined"
    :data-testid="props.testid"
  >
    <div :class="$style.head">
      <span
        class="text-title-2xs"
        :class="$style.label"
      >
        {{ props.title ?? t('How to play it') }}
      </span>
      <slot></slot>
    </div>
    <ol :class="$style.moves">
      <li
        v-for="move in list"
        :key="move.key"
        :data-move="move.key"
      >
        <span
          :class="$style.icon"
          aria-hidden="true"
        >
          <BrickIcon
            :name="move.icon"
            class="size-3.5"
          />
        </span>
        <span
          class="text-body-xs"
          :class="$style.text"
        >
          <span :class="$style.when">{{ move.when }}</span>
          <strong :class="[$style.what, props.dense ? 'text-body-strong-xs' : 'text-body-strong-sm']">
            {{ move.what }}
          </strong>
        </span>
      </li>
    </ol>
  </div>
</template>

<script setup lang="ts">
  // A betting system as three moves a visitor can follow at once: the first bet, what to do after a win, what to
  // do after a loss. Marked with a gold line, no box around it. Wide: the three moves side by side; compact (cards)
  // or a phone: one under another. The default slot goes next to the heading (the "How it works" button).
  import type { StrategyId } from '@/data/site'

  const props = defineProps<{
    /** One move under another, for narrow cards. */
    compact?: boolean
    /** One line per move ("After a win: …"), for results where the moves follow a verdict. */
    dense?: boolean
    tactic: StrategyId
    testid?: string
    /** The heading over the moves, "How to play it" by default. */
    title?: string
  }>()

  const { t } = useLocale()
  const { moves } = useTacticCopy()

  interface Move {
    icon: IconName
    key: string
    what: string
    when: string
  }

  const list = computed((): Move[] => {
    const value = moves(props.tactic)

    return [
      { icon: 'play-fill', key: 'start', what: value.start, when: t('First bet') },
      { icon: 'check', key: 'win', what: value.win, when: t('After a win') },
      { icon: 'close', key: 'loss', what: value.loss, when: t('After a loss') },
    ]
  })
</script>

<style module>
  .root {
    display: grid;
    gap: 10px;
    min-width: 0;
    padding: 2px 0 2px 14px;
    border-left: 2px solid var(--lab-accent);
  }

  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 6px 12px;
    min-height: 24px;
  }

  .label {
    color: var(--lab-accent);
  }

  .moves {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px 16px;

    li {
      display: grid;
      grid-template-columns: 28px minmax(0, 1fr);
      align-items: start;
      gap: 10px;
    }

    @media (max-width: 600px) {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .root[data-compact] .moves {
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
  }

  .icon {
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    margin-top: 2px;
    border-radius: 999px;
    background: var(--lab-high);
    color: var(--lab-text);
  }

  li[data-move='start'] .icon {
    background: var(--lab-accent-fill);
    color: var(--lab-ink);
  }

  /* The moment above the move; in the dense mode both on one line. */
  .text {
    display: grid;
    gap: 1px;
    min-width: 0;
  }

  .when {
    color: var(--lab-faint);
  }

  .what {
    color: var(--lab-text);
  }

  .root[data-dense] {
    gap: 8px;

    .moves {
      gap: 6px;

      li {
        grid-template-columns: 20px minmax(0, 1fr);
        gap: 8px;
      }
    }

    .icon {
      width: 20px;
      height: 20px;
      margin-top: 0;

      svg {
        width: 12px;
        height: 12px;
      }
    }

    .text {
      display: block;
    }

    .when::after {
      content: ': ';
    }
  }
</style>
