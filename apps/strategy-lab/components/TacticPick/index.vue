<template>
  <div
    :class="$style.root"
    :data-testid="props.testid"
  >
    <div :class="$style.head">
      <span
        :class="$style.icon"
        aria-hidden="true"
      >
        <BrickIcon
          :name="copy.icon(model)"
          class="size-5"
        />
      </span>
      <div class="flex min-w-0 flex-col gap-0.5">
        <span
          class="text-body-2xs"
          :class="$style.label"
        >
          {{ props.label ?? t('Strategy') }}
        </span>
        <strong class="truncate text-title-sm">{{ labels.strategy(model) }}</strong>
      </div>
      <button
        v-if="!props.fixed"
        type="button"
        class="text-body-strong-xs"
        :class="$style.change"
        :data-testid="`${props.testid}-change`"
        @click="open"
      >
        <BrickIcon
          name="refresh"
          class="size-4"
        />
        {{ t('Change') }}
      </button>
    </div>

    <slot />

    <p
      class="text-body-xs"
      :class="$style.short"
    >
      {{ labels.strategyShort(model) }}
    </p>

    <ol
      v-if="!props.brief"
      :class="$style.moves"
      :aria-label="t('How to play it')"
    >
      <li
        v-for="move in moveList"
        :key="move.key"
        :data-move="move.key"
      >
        <span
          :class="$style.moveIcon"
          aria-hidden="true"
        >
          <BrickIcon
            :name="move.icon"
            class="size-3"
          />
        </span>
        <span class="text-body-xs">
          <span :class="$style.when">{{ move.when }}</span>
          <strong :class="$style.what">{{ move.what }}</strong>
        </span>
      </li>
    </ol>

    <button
      type="button"
      class="text-body-strong-sm"
      :class="$style.more"
      :data-testid="`${props.testid}-guide`"
      @click="tacticSheet.open(model, props.play)"
    >
      <BrickIcon
        name="book"
        class="size-4"
      />
      {{ t('Step-by-step instruction') }}
    </button>

    <dialog
      v-if="!props.fixed"
      ref="dialogRef"
      :class="$style.dialog"
      :aria-label="t('Choose a strategy')"
      :data-testid="`${props.testid}-dialog`"
      @click="onDialogClick"
    >
      <div :class="$style.sheet">
        <div :class="$style.sheetHead">
          <div class="flex min-w-0 flex-col gap-1">
            <strong class="text-title-lg">{{ t('Choose a strategy') }}</strong>
            <span class="text-body-xs">{{ t('Each one in a line; the full guide opens from the form.') }}</span>
          </div>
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
        </div>
        <ul
          :class="$style.options"
          role="radiogroup"
          :aria-label="t('Strategy')"
        >
          <li
            v-for="item in ALL_TACTICS"
            :key="item"
          >
            <button
              type="button"
              role="radio"
              :aria-checked="item === model"
              :class="$style.option"
              :data-testid="`${props.testid}-option-${item}`"
              @click="choose(item)"
            >
              <span
                :class="$style.icon"
                aria-hidden="true"
              >
                <BrickIcon
                  :name="copy.icon(item)"
                  class="size-5"
                />
              </span>
              <span class="flex min-w-0 flex-col gap-0.5">
                <strong class="text-title-xs">{{ labels.strategy(item) }}</strong>
                <span
                  class="text-body-xs"
                  :class="$style.short"
                >
                  {{ labels.strategyShort(item) }}
                </span>
              </span>
              <span
                class="text-body-strong-2xs"
                :class="$style.level"
              >
                {{ copy.level(item) }}
              </span>
            </button>
          </li>
        </ul>
      </div>
    </dialog>
  </div>
</template>

<script setup lang="ts">
  // A strategy in a form, as steps: which one and what it is in a line, the three moves to follow, a way to the
  // full guide (the strategy sheet) and "Change", which opens the list of all systems with one line each. Replaces a
  // row of chips plus a long instruction, so the run button stays close.
  import type { TacticSheetGame } from '@/composables/tactic-sheet'
  import type { StrategyId } from '@/data/site'

  import { ALL_TACTICS } from '@/data/lab'

  interface Move {
    icon: IconName
    key: string
    what: string
    when: string
  }

  const props = defineProps<{
    /** Only which strategy and its line, no moves: the full guide is one tap away (the game sheet). */
    brief?: boolean
    /** The strategy is set by the page (a strategy page): no "Change". */
    fixed?: boolean
    label?: string
    /** The game this choice is for: the strategy sheet plays the strategy there. */
    play?: TacticSheetGame
    testid: string
  }>()
  const model = defineModel<StrategyId>({ required: true })

  const { t } = useLocale()
  const labels = useLabels()
  const copy = useTacticCopy()
  const tacticSheet = useTacticSheet()
  const dialogRef = ref<HTMLDialogElement>()

  const moveList = computed((): Move[] => {
    const value = copy.moves(model.value)
    return [
      { icon: 'play-fill', key: 'start', what: value.start, when: t('First bet') },
      { icon: 'check', key: 'win', what: value.win, when: t('After a win') },
      { icon: 'close', key: 'loss', what: value.loss, when: t('After a loss') },
    ]
  })

  function choose(tactic: StrategyId): void {
    model.value = tactic
    close()
  }

  function close(): void {
    dialogRef.value?.close()
  }

  /** A click on the dimmed page around the sheet closes it. */
  function onDialogClick(event: MouseEvent): void {
    if (event.target === dialogRef.value) {
      close()
    }
  }

  function open(): void {
    dialogRef.value?.showModal()
  }
</script>

<style module>
  /* Marked with a gold line, no box: the strategy is a step of the form, not a card of its own. */
  .root {
    display: grid;
    gap: 10px;
    min-width: 0;
    padding: 2px 0 2px 14px;
    border-left: 2px solid var(--lab-accent);
  }

  .head {
    display: grid;
    grid-template-columns: 40px minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
  }

  .icon {
    display: grid;
    flex: none;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: var(--lab-accent-soft);
    color: var(--lab-accent);
  }

  .label {
    color: var(--lab-accent);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .change {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    padding: 0 12px;
    border-radius: 999px;
    background: var(--lab-raised);
    color: var(--lab-text);
    cursor: pointer;
    transition: background 0.15s ease;

    &:hover {
      background: var(--lab-high);
    }
  }

  .short {
    color: var(--lab-muted);
  }

  .moves {
    display: grid;
    gap: 6px;

    li {
      display: grid;
      grid-template-columns: 20px minmax(0, 1fr);
      align-items: start;
      gap: 8px;
    }
  }

  .moveIcon {
    display: grid;
    place-items: center;
    width: 20px;
    height: 20px;
    border-radius: 999px;
    background: var(--lab-high);
    color: var(--lab-text);
  }

  .moves li[data-move='start'] .moveIcon {
    background: var(--lab-accent-fill);
    color: var(--lab-ink);
  }

  .when {
    color: var(--lab-faint);

    &::after {
      content: ': ';
    }
  }

  .what {
    color: var(--lab-text);
  }

  /* The way to the full instruction and the demo: a clear button, not a quiet link. */
  .more {
    display: inline-flex;
    align-items: center;
    justify-self: start;
    gap: 8px;
    min-height: 40px;
    padding: 0 14px;
    border-radius: 12px;
    background: var(--lab-accent-soft);
    color: var(--lab-accent);
    box-shadow: inset 0 0 0 1px var(--lab-accent-line);
    cursor: pointer;
    transition: background 0.15s ease;

    &:hover {
      background: color-mix(in srgb, var(--lab-accent) 22%, transparent);
    }
  }

  .dialog {
    overflow: hidden;
    width: min(560px, calc(100vw - 32px));
    max-height: min(720px, calc(100dvh - 64px));
    margin: auto;
    padding: 0;
    border-radius: var(--lab-radius-lg);
    background: var(--lab-surface);
    box-shadow:
      0 0 0 1px var(--lab-line-soft),
      0 40px 80px -30px rgba(0, 0, 0, 0.9);
    color: var(--lab-text);

    &::backdrop {
      background: rgba(4, 6, 12, 0.76);
      backdrop-filter: blur(6px);
    }

    &[open] {
      animation: pickIn 0.2s ease-out;
    }

    @media (max-width: 600px) {
      width: 100vw;
      max-width: 100vw;
      max-height: 88dvh;
      margin: auto 0 0;
      border-radius: var(--lab-radius-lg) var(--lab-radius-lg) 0 0;
    }
  }

  .sheet {
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    gap: 14px;
    max-height: inherit;
    padding: 20px;

    @media (max-width: 600px) {
      padding: 16px 12px calc(16px + env(safe-area-inset-bottom));
    }
  }

  .sheetHead {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: start;
    gap: 12px;

    span {
      color: var(--lab-muted);
    }
  }

  .close {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: var(--lab-raised);
    color: var(--lab-text);
    cursor: pointer;
  }

  .options {
    display: grid;
    gap: 6px;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .option {
    display: grid;
    grid-template-columns: 40px minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding: 10px 12px;
    border-radius: 14px;
    color: var(--lab-text);
    text-align: left;
    cursor: pointer;
    transition: background 0.15s ease;

    &:hover {
      background: var(--lab-raised);
    }

    &[aria-checked='true'] {
      background: var(--lab-accent-soft);
      box-shadow: inset 0 0 0 1px var(--lab-accent-line);
    }
  }

  .level {
    padding: 3px 8px;
    border-radius: 999px;
    background: var(--lab-raised);
    color: var(--lab-muted);
  }

  @keyframes pickIn {
    from {
      opacity: 0;
      transform: translateY(12px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .dialog[open] {
      animation: none;
    }
  }
</style>
