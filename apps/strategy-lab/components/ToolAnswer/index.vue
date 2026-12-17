<template>
  <aside
    v-if="answers"
    :class="$style.root"
    :data-testid="`tool-answer-${props.tool}`"
  >
    <span
      class="text-title-2xs"
      :class="$style.eyebrow"
    >
      <BrickIcon
        name="flash"
        class="size-3.5"
      />
      {{ t('Short answer') }}
    </span>

    <template v-if="props.tool === 'picker' && best">
      <p class="text-body-md">
        {{
          t('The AI pick for %s, budget %s, goal %s: %s with %s reaches the goal in %s of 100 sessions.', [
            game.title,
            money(answers.picker.budget),
            labLabels.goalAmount(answers.picker.goal, answers.picker.budget),
            labels.strategy(best.tactic),
            targetLabel(best.target),
            formatNumber(best.goalShare * 100, 0),
          ])
        }}
      </p>
      <ol :class="$style.list">
        <li
          v-for="item in answers.picker.finals"
          :key="item.id"
        >
          <span :class="$style.name">
            <strong class="text-body-strong-sm">{{ labels.strategy(item.tactic) }}</strong>
            <span class="text-body-2xs">{{ targetLabel(item.target) }}</span>
          </span>
          <LabTacticInfo :tactic="item.tactic" />
          <span :class="$style.share">
            <strong class="text-title-md">{{ formatPercent(item.goalShare, 2) }}</strong>
            <span class="text-body-2xs">{{ t('out of chips %s', [formatPercent(item.bustShare, 2)]) }}</span>
            <span
              v-if="counterpart && item.ownShare !== undefined"
              class="text-body-2xs"
            >
              {{ counterpart.title }} {{ formatPercent(item.ownShare, 1) }}
            </span>
          </span>
        </li>
      </ol>
      <p
        class="text-body-2xs"
        :class="$style.note"
      >
        {{
          t('%s sessions per strategy in the search, %s in the final check · RTP %s · seed %s', [
            formatNumber(LAB_SEARCH_SESSIONS),
            formatNumber(LAB_CHECK_SESSIONS),
            formatPercent(primary.rtp, 1),
            LAB_SEED,
          ])
        }}
      </p>
    </template>

    <template v-else-if="props.tool === 'analysis'">
      <p class="text-body-md">
        {{
          t('%s on %s with %s, budget %s, goal %s: %s of 100 sessions reach the goal, %s run out of chips.', [
            labels.strategy(analysis.plan.strategy),
            game.title,
            targetLabel(analysis.plan.target),
            money(analysis.plan.budget),
            labLabels.goalAmount(analysis.plan.goal, analysis.plan.budget),
            formatNumber((analysis.ends.takeProfit / analysis.plan.sessions) * 100, 0),
            formatNumber((analysis.ends.bust / analysis.plan.sessions) * 100, 0),
          ])
        }}
      </p>
      <LabOutcomeBar
        :ends="analysis.ends"
        :goal="getGoalShareOfBudget(analysis.plan.goal)"
        :rounds="LAB_ROUNDS"
        :sessions="analysis.plan.sessions"
      />
      <p
        v-if="topTactic"
        class="text-body-sm"
        :class="$style.top"
      >
        {{
          t('Of %s systems on the same rounds, %s reaches the goal most often: %s.', [
            analysis.tactics.length,
            labels.strategy(topTactic.strategy),
            formatPercent(topTactic.goalShare, 1),
          ])
        }}
      </p>
      <p
        class="text-body-2xs"
        :class="$style.note"
      >
        {{
          t('%s simulated sessions · RTP %s · seed %s', [
            formatNumber(analysis.plan.sessions),
            formatPercent(analysis.rtp, 1),
            analysis.plan.seed,
          ])
        }}
      </p>
    </template>
  </aside>
</template>

<script setup lang="ts">
  // The answer of a tool with its default form, computed while the site is built (utils/tool-answers.ts): the
  // most played quick game, $100, goal +50%, the default seed. It is what the tool shows when the visitor presses
  // its button without changing anything, so the HTML a search engine reads holds a real result.
  import type { ToolAnswers } from '@/utils/tool-answers'

  import {
    getGoalShareOfBudget,
    getLabTarget,
    getPrimary,
    LAB_CHECK_SESSIONS,
    LAB_ROUNDS,
    LAB_SEARCH_SESSIONS,
    LAB_SEED,
  } from '@/data/lab'
  import { getDefaultGame } from '@/data/popular'
  import { getPickerCounterpart } from '@/utils/picker'

  const props = defineProps<{ tool: 'analysis' | 'picker' }>()

  const { t } = useLocale()
  const labels = useLabels()
  const labLabels = useLabLabels()
  const { formatNumber, formatPercent } = useMarket()
  const { money } = useCurrency()

  const { data } = await useFetch<ToolAnswers>('/tool-answers.json', { key: 'tool-answers' })

  const game = getDefaultGame()
  const primary = getPrimary(game)
  const counterpart = getPickerCounterpart(game)
  // The file was built for the same default game; if the two ever differ, the card is left out, not mislabelled.
  const answers = computed(() =>
    data.value && data.value.picker.game === game.id && data.value.analysis.plan.game === game.id
      ? data.value
      : undefined,
  )
  const analysis = computed(() => answers.value?.analysis ?? emptyAnalysis())
  const best = computed(() => answers.value?.picker.finals[0])
  const topTactic = computed(() => analysis.value.tactics[0])

  function emptyAnalysis(): ToolAnswers['analysis'] {
    return {
      ends: { bust: 0, maxRounds: 0, stopLoss: 0, takeProfit: 0 },
      meanResult: 0,
      medianResult: 0,
      plan: { budget: 0, game: game.id, goal: 'half', seed: LAB_SEED, sessions: 1, strategy: 'flat', target: '' },
      rtp: primary.rtp,
      tactics: [],
    }
  }

  function targetLabel(id: string): string {
    return labLabels.target(game, getLabTarget(game, id))
  }
</script>

<style module>
  /* The short answer of a tool page: a card with a gold line on its left edge, like the game pages. */
  .root {
    display: grid;
    gap: 14px;
    padding: 20px 22px;
    border-radius: var(--lab-radius-lg);
    background: var(--lab-surface);
    box-shadow:
      inset 3px 0 0 var(--lab-accent),
      var(--lab-lift);

    > p {
      color: var(--lab-text);
    }

    @media (max-width: 600px) {
      padding: 16px;
    }
  }

  .eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--lab-accent);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .list {
    display: grid;

    li {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto auto;
      align-items: center;
      gap: 10px;
      padding-block: 10px;
    }

    li + li {
      border-top: 1px solid var(--lab-line-soft);
    }
  }

  .name {
    display: grid;
    gap: 2px;

    strong {
      color: var(--lab-text);
    }

    span {
      color: var(--lab-muted);
    }
  }

  .share {
    display: grid;
    justify-items: end;
    gap: 2px;
    min-width: 5.5em;

    strong {
      color: var(--lab-gain);
      font-variant-numeric: tabular-nums;
    }

    span {
      color: var(--lab-faint);
      white-space: nowrap;
    }
  }

  .top {
    color: var(--lab-muted) !important;
  }

  .note {
    color: var(--lab-faint) !important;
  }
</style>
