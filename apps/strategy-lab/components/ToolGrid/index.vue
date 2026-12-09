<template>
  <ul
    :class="$style.grid"
    :data-bento="isBento || undefined"
    data-testid="tool-grid"
  >
    <li
      v-for="tool in tools"
      :key="tool.id"
      :data-big="(isBento && tool.art) || undefined"
    >
      <NuxtLink
        :to="localePath(tool.path)"
        class="lab-card lab-card--hover"
        :class="$style.card"
        :data-testid="`tool-${tool.id}`"
      >
        <span :class="$style.icon">
          <BrickIcon
            :name="tool.icon"
            class="size-5"
          />
        </span>
        <span :class="$style.text">
          <strong
            class="text-title-md"
            :class="$style.name"
          >
            {{ tool.title }}
            <LabNewBadge v-if="tool.id === 'predictor'" />
          </strong>
          <span class="text-body-sm">{{ tool.text }}</span>
        </span>
        <BrickIcon
          name="arrow-up-right"
          class="size-5"
          :class="$style.arrow"
        />
        <!-- Decor of the two main tools: a strategy × bet matrix, and the 10 rounds of a plan in its fixed mix. -->
        <span
          v-if="isBento && tool.art === 'matrix'"
          :class="[$style.art, $style.matrix]"
          aria-hidden="true"
        >
          <i
            v-for="cell in MATRIX"
            :key="cell.id"
            :data-scale="cell.tone"
          ></i>
        </span>
        <span
          v-else-if="isBento && tool.art === 'rounds'"
          :class="[$style.art, $style.rounds]"
          aria-hidden="true"
        >
          <i
            v-for="(tone, index) in ROUNDS"
            :key="index"
            :data-scale="tone"
          >
            {{ index + 1 }}
          </i>
        </span>
      </NuxtLink>
    </li>
  </ul>
</template>

<script setup lang="ts">
  // Every tool of the lab as cards: on the home page a bento of six (the picker and the predictor are large and
  // carry a small drawing), on a tool page a plain row of the other five (`exclude` is the page's own tool).
  import { ALL_TACTICS, LAB_SESSIONS } from '@/data/lab'
  import { PLAN_TIERS } from '@/data/predictor'
  import { type ScaleTone } from '@/utils/scale'

  type ToolId = 'analysis' | 'compare' | 'picker' | 'predictor' | 'strategies' | 'wagering'

  const props = withDefaults(defineProps<{ exclude?: ToolId }>(), { exclude: undefined })

  const { localePath, t } = useLocale()
  const { formatNumber } = useMarket()

  const all: {
    art?: 'matrix' | 'rounds'
    icon: IconName
    id: ToolId
    path: string
    text: string
    title: string
  }[] = [
    {
      art: 'matrix',
      icon: 'sparkles',
      id: 'picker',
      path: '/picker',
      text: t('Every betting system with every bet of the game on thousands of sessions: the three that fit.'),
      title: t('AI strategy picker'),
    },
    {
      art: 'rounds',
      icon: 'brain',
      id: 'predictor',
      path: '/ai-predictor',
      text: t('A plan of 10 bets for the next 10 rounds, with the chance of each one.'),
      title: t('AI predictor'),
    },
    {
      icon: 'chart-bar',
      id: 'analysis',
      path: '/analysis',
      text: t('%s sessions of your tactic: chances, the balance chart, other systems.', [
        formatNumber(LAB_SESSIONS),
      ]),
      title: t('Strategy analysis'),
    },
    {
      icon: 'layers',
      id: 'strategies',
      path: '/strategies',
      text: t('%s systems step by step and the games where each one works best.', [ALL_TACTICS.length]),
      title: t('Strategies and games for them'),
    },
    {
      icon: 'scale',
      id: 'compare',
      path: '/compare',
      text: t('RTP, the cost of 100 bets and the best strategy of three games side by side.'),
      title: t('Game comparison'),
    },
    {
      icon: 'calculator',
      id: 'wagering',
      path: '/wagering-calculator',
      text: t('How much to wager for a bonus and what it costs on average.'),
      title: t('Wagering calculator'),
    },
  ]

  const isBento = computed(() => !props.exclude)
  const tools = computed(() => all.filter((tool) => tool.id !== props.exclude))

  // Decor only: a fixed pattern in the colours of the data scale, no numbers.
  const PATTERN = 'hmhlmmhmmlhhmlmmmhmllmmhm'
  const TONES: Record<string, ScaleTone> = { h: 'high', l: 'low', m: 'mid' }
  const MATRIX = [...PATTERN].map((letter, id) => ({ id, tone: TONES[letter] }))
  const ROUNDS: ScaleTone[] = [
    ...Array<ScaleTone>(PLAN_TIERS.good).fill('high'),
    ...Array<ScaleTone>(PLAN_TIERS.fair).fill('mid'),
    ...Array<ScaleTone>(PLAN_TIERS.bad).fill('low'),
  ]
</script>

<style module>
  .name {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 12px;

    > li {
      display: grid;
      min-width: 0;
    }

    &[data-bento] {
      grid-template-columns: repeat(4, minmax(0, 1fr));

      > li[data-big] {
        grid-column: span 2;
      }

      @media (max-width: 1024px) {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      @media (max-width: 600px) {
        grid-template-columns: minmax(0, 1fr);

        > li[data-big] {
          grid-column: auto;
        }
      }
    }
  }

  .card {
    position: relative;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-content: start;
    align-items: start;
    gap: 14px;
    overflow: hidden;
    min-height: 100%;
    padding: 20px;
    color: var(--lab-text);

    @media (max-width: 600px) {
      padding: 16px;
      border-radius: 20px;
    }
  }

  /* A row of five narrow cards: the icon and the arrow on top, the text under them over the whole width. */
  .grid:not([data-bento]) .card {
    grid-template-columns: minmax(0, 1fr) auto;

    .icon {
      grid-area: 1 / 1;
    }

    .arrow {
      grid-area: 1 / 2;
    }

    .text {
      grid-column: 1 / -1;
    }

    @media (max-width: 600px) {
      grid-template-columns: auto minmax(0, 1fr) auto;
      align-items: center;

      .text {
        grid-area: 1 / 2;
      }

      .arrow {
        grid-area: 1 / 3;
      }
    }
  }

  .icon {
    display: grid;
    width: 44px;
    height: 44px;
    place-items: center;
    border-radius: 14px;
    background: var(--lab-accent-soft);
    color: var(--lab-accent);
    transition:
      background 0.2s ease,
      color 0.2s ease;
  }

  .card:hover .icon {
    background: var(--lab-accent);
    color: var(--lab-ink);
  }

  .text {
    display: grid;
    gap: 4px;
    min-width: 0;

    span {
      color: var(--lab-muted);
    }
  }

  .arrow {
    color: var(--lab-faint);
    transition:
      color 0.2s ease,
      transform 0.2s ease;
  }

  .card:hover .arrow {
    color: var(--lab-accent);
    transform: translate(2px, -2px);
  }

  /* The large cards keep a strip for the drawing under the text. */
  .art {
    grid-column: 1 / -1;
    margin-top: 4px;
  }

  .matrix {
    display: grid;
    grid-template-columns: repeat(10, minmax(0, 1fr));
    gap: 5px;

    i {
      height: 18px;
      border-radius: 6px;
      background: color-mix(in srgb, var(--scale) 26%, transparent);
    }

    i:nth-child(3n) {
      background: color-mix(in srgb, var(--scale) 44%, transparent);
    }

    /* Ten in a row on a wide card: the last five of the 25 cells would start a third row. */
    i:nth-child(n + 21) {
      display: none;
    }
  }

  .rounds {
    display: grid;
    grid-template-columns: repeat(10, minmax(0, 1fr));
    gap: 5px;

    i {
      display: grid;
      height: 41px;
      place-items: center;
      border-radius: 10px;
      background: color-mix(in srgb, var(--scale) 18%, transparent);
      color: var(--scale);
      font-size: 13px;
      font-style: normal;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
    }
  }
</style>
