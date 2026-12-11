<template>
  <div
    :class="$style.root"
    :data-testid="`study-result-${props.game.id}`"
  >
    <!-- The chart of the embeddable SVG (utils/research-chart.ts) in page markup: it reflows on a phone and its
         labels follow the page language. -->
    <figure :class="$style.chart">
      <ol :class="$style.bars">
        <li
          v-for="row in props.game.rows"
          :key="row.strategy"
        >
          <span class="text-body-strong-sm">{{ labels.strategy(row.strategy) }}</span>
          <strong class="text-title-sm">{{ percent(row.goal) }}</strong>
          <span
            :class="$style.bar"
            role="img"
            :aria-label="barLabel(row)"
          >
            <i
              v-for="part in parts"
              :key="part.key"
              :data-key="part.key"
              :style="{ flexGrow: row[part.key] }"
            ></i>
          </span>
        </li>
      </ol>
      <figcaption
        class="text-body-xs"
        :class="$style.legend"
      >
        <span
          v-for="part in parts"
          :key="part.key"
          :data-key="part.key"
        >
          {{ part.label }}
        </span>
      </figcaption>
    </figure>
    <div :class="$style.scroll">
      <table
        :class="$style.table"
        :aria-label="props.caption"
      >
        <thead class="text-body-strong-xs">
          <tr>
            <th scope="col">{{ t('System') }}</th>
            <th scope="col">{{ goalLabel }}</th>
            <th scope="col">{{ bustLabel }}</th>
            <th scope="col">{{ outLabel }}</th>
            <th scope="col">{{ t('Average result') }}</th>
            <th scope="col">{{ t('Lost per %s wagered', [money(100)]) }}</th>
            <th scope="col">{{ t('Largest bet') }}</th>
          </tr>
        </thead>
        <tbody class="text-body-sm mb:text-body-xs">
          <tr
            v-for="row in props.game.rows"
            :key="row.strategy"
          >
            <th scope="row">
              <NuxtLink :to="strategyPath(row.strategy)">{{ labels.strategy(row.strategy) }}</NuxtLink>
            </th>
            <td>
              <strong>{{ percent(row.goal) }}</strong>
              <span class="text-body-2xs">{{ percent(row.goalLow) }}–{{ percent(row.goalHigh) }}</span>
            </td>
            <td>
              <strong>{{ percent(row.bust) }}</strong>
            </td>
            <td>
              <strong>{{ percent(row.out) }}</strong>
            </td>
            <td>
              <strong>{{ signedMoney(row.meanProfit) }}</strong>
              <span class="text-body-2xs">{{ t('expected %s', [signedMoney(row.expectedProfit)]) }}</span>
            </td>
            <td>
              <strong>{{ cents(row.lossPer100) }}</strong>
            </td>
            <td>
              <strong>{{ money(row.maxBet) }}</strong>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p
      class="text-body-xs"
      :class="$style.note"
    >
      {{
        t(
          'Under the share: its 95% Wilson interval. Expected: −(1 − RTP) × the amount the system wagered on average, the result the house edge predicts.',
        )
      }}
    </p>
  </div>
</template>

<script setup lang="ts">
  // One game of a data study: how the sessions of every system ended, as bars, then the full table. Money is in US
  // dollars whatever the visitor's currency: the study ran in dollars and its files are in dollars. Numbers are
  // formatted by the page language only, so the prerendered HTML and the hydrated page agree.
  import type { StudySettings } from '@/data/research'
  import type { StudyGameResult, StudyRow } from '@/utils/sim/research'

  import { TACTIC_PAGES } from '@/data/lab'
  import { getLocaleIso, type StrategyId } from '@/data/site'
  import { formatMoneyExact, formatPercentFixed } from '@/utils/format'

  const props = defineProps<{
    caption: string
    game: StudyGameResult
    settings: StudySettings
  }>()

  const { locale, localePath, t } = useLocale()
  const labels = useLabels()
  const iso = computed(() => getLocaleIso(locale.value))

  const money = (value: number): string => formatMoneyExact(value, iso.value, 'USD')
  /** A column of results in cents: $1.00 next to $0.85. */
  const cents = (value: number): string => formatMoneyExact(value, iso.value, 'USD', 2)
  const percent = (value: number): string => formatPercentFixed(value, iso.value, 1)

  function signedMoney(value: number): string {
    const amount = cents(Math.abs(value))
    if (value > 0) {
      return `+${amount}`
    }
    return value < 0 ? `−${amount}` : amount
  }

  const goalLabel = computed(() => t('Reached %s', [money(props.settings.bankroll + props.settings.goal)]))
  const bustLabel = computed(() => t('Lost the %s', [money(props.settings.bankroll)]))
  const outLabel = computed(() => t('Short after %s rounds', [props.settings.maxRounds]))

  const parts = computed((): { key: 'bust' | 'goal' | 'out'; label: string }[] => [
    { key: 'goal', label: goalLabel.value },
    { key: 'bust', label: bustLabel.value },
    { key: 'out', label: outLabel.value },
  ])

  function barLabel(row: StudyRow): string {
    return parts.value.map((part) => `${part.label}: ${percent(row[part.key])}`).join(', ')
  }

  function strategyPath(id: StrategyId): string {
    return localePath(TACTIC_PAGES.includes(id) ? `/strategies/${id}` : `/strategies?tactic=${id}`)
  }
</script>

<style module>
  .root {
    display: grid;
    gap: 24px;
  }

  /* The same three colours as the embedded chart: reached the goal, lost the bankroll, still short at the limit. */
  [data-key='goal'] {
    --part: var(--lab-gain);
  }

  [data-key='bust'] {
    --part: var(--lab-loss);
  }

  [data-key='out'] {
    --part: rgba(156, 168, 198, 0.32);
  }

  .chart {
    display: grid;
    gap: 16px;
    max-width: 860px;
  }

  /* Desktop: name, bar, share on one line. Phone: name and share above a full-width bar. */
  .bars {
    display: grid;
    gap: 12px;

    > li {
      display: grid;
      grid-template-columns: 9.5em minmax(0, 1fr) 4.5em;
      grid-template-areas: 'name bar value';
      align-items: center;
      gap: 16px;

      @media (max-width: 600px) {
        grid-template-columns: minmax(0, 1fr) auto;
        grid-template-areas:
          'name value'
          'bar bar';
        gap: 6px 12px;
      }
    }

    > li > span:first-child {
      grid-area: name;
      color: var(--lab-text);
    }

    > li > strong {
      grid-area: value;
      color: var(--lab-gain);
      font-variant-numeric: tabular-nums;
      text-align: right;
    }
  }

  .bar {
    display: flex;
    grid-area: bar;
    gap: 2px;
    overflow: hidden;
    height: 14px;
    border-radius: 4px;

    i {
      flex-basis: 0;
      background: var(--part);
    }
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 20px;
    color: var(--lab-muted);

    > span {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }

    > span::before {
      width: 12px;
      height: 12px;
      border-radius: 3px;
      background: var(--part);
      content: '';
    }
  }

  /* On a phone the table is wider than the screen: it scrolls inside, the system stays in view. */
  .scroll {
    overflow-x: auto;
    overscroll-behavior-x: contain;
  }

  .table {
    width: 100%;
    min-width: 720px;
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;

    th,
    td {
      padding: 10px 12px;
      border-bottom: 1px solid var(--lab-line-soft);
      text-align: right;
      vertical-align: top;

      @media (max-width: 600px) {
        padding: 8px;
      }
    }

    thead th {
      color: var(--lab-muted);
      vertical-align: bottom;
    }

    tbody th,
    thead th:first-child {
      position: sticky;
      left: 0;
      background: var(--lab-base);
      text-align: left;
    }

    tbody th a {
      color: var(--lab-text);
      text-decoration: underline;
      text-decoration-color: var(--lab-line);
      text-underline-offset: 3px;
    }

    tbody th a:hover {
      color: var(--lab-accent);
      text-decoration-color: var(--lab-accent-line);
    }

    td strong {
      display: block;
      color: var(--lab-text);
      font-weight: inherit;
      white-space: nowrap;
    }

    td span {
      display: block;
      color: var(--lab-faint);
      white-space: nowrap;
    }
  }

  .note {
    max-width: 720px;
    color: var(--lab-faint);
  }
</style>
