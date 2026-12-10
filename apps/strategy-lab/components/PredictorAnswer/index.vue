<template>
  <aside
    :class="$style.root"
    data-testid="predictor-answer"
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
    <p class="text-body-md">
      {{
        t(
          'No app sees the next round: rounds are random and independent. In the %s model, RTP %s, a round reaches ×N with chance RTP ÷ N. Provably fair proves a round was fixed before it starts, not what it will be.',
          [labGame.title, formatPercent(primary.rtp, 1)],
        )
      }}
    </p>
    <ul :class="$style.stats">
      <li
        v-for="item in rows"
        :key="item.id"
      >
        <span class="text-body-2xs">{{ item.label }}</span>
        <strong class="text-title-lg">{{ formatPercent(item.chance, 1) }}</strong>
      </li>
    </ul>
    <p
      class="text-body-2xs"
      :class="$style.note"
    >
      {{ t('Chance of one round in the %s model, exact for the model.', [labGame.title]) }}
    </p>
  </aside>
</template>

<script setup lang="ts">
  // The first screen of a predictor landing: whether a predictor can work, then the exact model chance of every
  // cash-out of the game it plays (Aviaspin for Aviator, Tower for Mines), computed while the page is built so the
  // HTML already holds the numbers. Same formula as the forecast cards: RTP ÷ multiplier.
  import { getPredictorGame, toPlayGame } from '@/data/catalog'
  import { getPrimary, getTargetChance, type LabGameId } from '@/data/lab'

  const props = defineProps<{ game: LabGameId }>()

  const { t } = useLocale()
  const labLabels = useLabLabels()
  const { formatPercent } = useMarket()

  const original = getPredictorGame(props.game)
  if (!original) {
    throw new Error(`No predictor game for ${props.game}`)
  }
  const labGame = toPlayGame(original)
  const primary = getPrimary(labGame)

  const rows = computed(() =>
    labGame.targets.map((target) => ({
      chance: getTargetChance(labGame, target, primary.rtp),
      id: target.id,
      label: labLabels.target(labGame, target),
    })),
  )
</script>

<style module>
  /* Same card as the short answer of a game page: a gold line on its left edge. */
  .root {
    display: grid;
    gap: 12px;
    padding: 20px 22px;
    border-radius: var(--lab-radius-lg);
    background: var(--lab-surface);
    box-shadow:
      inset 3px 0 0 var(--lab-accent),
      var(--lab-lift);

    p {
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

  .stats {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;

    li {
      display: grid;
      gap: 2px;
      padding: 12px 14px;
      border-radius: 14px;
      background: var(--lab-raised);
    }

    span {
      color: var(--lab-muted);
    }

    strong {
      color: var(--lab-text);
      font-variant-numeric: tabular-nums;
    }

    @media (max-width: 600px) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  .note {
    color: var(--lab-faint) !important;
  }
</style>
