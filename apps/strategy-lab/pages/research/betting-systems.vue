<template>
  <div class="lab-page">
    <LabPageHead
      :title="content.h1"
      :lead="content.lead"
      :lang="content.lang"
      :eyebrow="`${t('Data study')} · ${runDate}`"
      :breadcrumbs="breadcrumbs"
    >
      <template #aside>
        <dl
          class="lab-card"
          :class="$style.facts"
          data-testid="study-facts"
        >
          <div
            v-for="item in facts"
            :key="item.label"
          >
            <dt class="text-body-xs">{{ item.label }}</dt>
            <dd class="text-title-md">{{ item.value }}</dd>
          </div>
        </dl>
      </template>
    </LabPageHead>

    <LabSection
      :eyebrow="t('Key findings')"
      :title="t('What %s sessions per system show', [formatNumber(settings.sessions, locale)])"
      testid="study-findings"
    >
      <ul :class="$style.findings">
        <li
          v-for="item in findings"
          :key="item.id"
          :data-testid="`study-finding-${item.id}`"
        >
          <strong class="text-headline-sm mb:text-title-lg">{{ item.value }}</strong>
          <p class="text-body-md">{{ item.text }}</p>
        </li>
      </ul>
    </LabSection>

    <LabSection
      v-if="benchmark"
      id="exact-check"
      class="scroll-mt-24"
      :title="benchmark.heading"
      :lead="benchmark.lead"
      testid="study-exact-check"
    >
      <div :class="$style.benchmark">
        <a href="/research/roulette-check.svg">
          <img
            src="/research/roulette-check.svg"
            :alt="benchmark.alt"
            width="1200"
            height="790"
            loading="lazy"
          />
        </a>
        <div class="flex min-w-0 flex-col gap-4 text-body-md">
          <p>{{ benchmark.finding }}</p>
          <p>{{ benchmark.method }}</p>
          <p>{{ benchmark.check }}</p>
          <div :class="$style.actions">
            <a
              v-for="item in benchmarkFiles"
              :key="item.path"
              :href="item.path"
              class="lab-btn lab-btn--ghost lab-btn--sm"
              :download="item.download"
            >
              {{ benchmark[item.label] }}
            </a>
          </div>
          <p class="text-body-sm">{{ benchmark.source }}</p>
          <LabSourceCopy
            v-if="content.sourceCopy"
            :labels="content.sourceCopy"
            :text="`${benchmark.source}\n${pageUrl}#exact-check\nhttps://creativecommons.org/licenses/by/4.0/`"
          />
        </div>
      </div>
    </LabSection>

    <LabSection
      v-for="game in study.games"
      :id="game.id"
      :key="game.id"
      class="scroll-mt-24"
      :eyebrow="gameCopy[game.id].eyebrow"
      :title="gameCopy[game.id].title"
      :lead="gameCopy[game.id].lead"
      :testid="`study-game-${game.id}`"
    >
      <LabStudyResult
        :game="game"
        :settings="settings"
        :caption="gameCopy[game.id].title"
      />
    </LabSection>

    <LabSection
      id="data"
      class="scroll-mt-24"
      band
      :eyebrow="t('Use the data')"
      :title="t('Embed the chart, download the table')"
      :lead="t('Free to reuse with a link to this page (CC BY 4.0).')"
      testid="study-data"
    >
      <div :class="$style.reuse">
        <div :class="$style.embed">
          <LabChoiceChips
            v-model="embedGame"
            :options="embedOptions"
            :label="t('Chart')"
            testid="study-embed-game"
          />
          <pre
            :class="$style.code"
            class="text-body-xs"
            data-testid="study-embed-code"
          ><code>{{ embedCode }}</code></pre>
          <div :class="$style.actions">
            <button
              type="button"
              class="lab-btn lab-btn--sm"
              data-testid="study-embed-copy"
              @click="copyEmbed"
            >
              <BrickIcon
                :name="copied ? 'check' : 'share'"
                class="size-4"
              />
              {{ copied ? t('Copied') : t('Copy the embed code') }}
            </button>
            <a
              :href="chartPath(embedGame)"
              class="lab-btn lab-btn--ghost lab-btn--sm"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ t('Open the image') }}
              <BrickIcon
                name="arrow-up-right"
                class="size-4"
              />
            </a>
          </div>
          <p
            class="text-body-xs"
            :class="$style.hint"
          >
            {{ t('The chart is in English and names this page as its source.') }}
          </p>
        </div>
        <ul :class="$style.files">
          <li
            v-for="file in files"
            :key="file.path"
          >
            <a
              :href="file.path"
              :download="file.name"
              class="text-body-strong-sm"
              :data-testid="`study-file-${file.format}`"
            >
              <BrickIcon
                name="chart-bar"
                class="size-5"
              />
              <span>
                {{ file.title }}
                <small class="text-body-xs">{{ file.name }}</small>
              </span>
            </a>
          </li>
        </ul>
      </div>
    </LabSection>

    <LabPageArticle :content="content" />
    <LabMoreTools testid="study-tools" />
  </div>
</template>

<script setup lang="ts">
  // «8 betting systems × 10,000 sessions»: a dated data study other sites can cite and embed. The figures come from
  // /research/betting-systems.json (server/utils/research.ts runs data/research.ts through utils/sim), prerendered
  // with the page, so the HTML, the chart, the CSV and the JSON print the same run. The findings are computed from
  // the rows, never typed: a new run updates them.
  import type { StudyGameResult, StudyResult } from '@/utils/sim/research'

  import { SITE_NAME } from '@/data/site'
  import { formatMoneyExact, formatNumber, formatPercent, formatPercentFixed } from '@/utils/format'
  import { getStudyChartHeight, STUDY_CHART_WIDTH } from '@/utils/research-chart'

  const PAGE_ID = 'research/betting-systems'
  const DATA_PATH = `/${PAGE_ID}`

  const { locale, localePath, t } = useLocale()
  const labels = useLabels()
  const { track } = useAnalytics()
  const config = useRuntimeConfig()
  const content = await usePageContent(PAGE_ID)
  const benchmark = locale.value === 'en' ? content.benchmark : undefined
  const benchmarkFiles = [
    { download: true, label: 'csv', path: '/research/roulette-check.csv' },
    { download: true, label: 'code', path: '/research/roulette-check.py.txt' },
    { download: true, label: 'notebook', path: '/research/stopping-times.ipynb' },
    { download: false, label: 'figure', path: '/research/roulette-check.svg' },
  ] as const
  const { data } = await useFetch<StudyResult>(`${DATA_PATH}.json`, { key: 'systems-study' })

  if (!data.value) {
    throw createError({ fatal: true, statusCode: 500, statusMessage: 'Study data is missing' })
  }

  const study = data.value
  const settings = study.settings

  const money = (value: number): string => formatMoneyExact(value, locale.value, 'USD')
  const cents = (value: number): string => formatMoneyExact(value, locale.value, 'USD', 2)
  const percent = (value: number, digits = 1): string => formatPercent(value, locale.value, digits)
  const ratio = (value: number): string =>
    new Intl.NumberFormat(locale.value, { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(value)
  const goalMoney = computed(() => money(settings.bankroll + settings.goal))
  const bankMoney = computed(() => money(settings.bankroll))
  // The run date in the page language, read in UTC so the server and the browser print the same day.
  const runDate = computed(() =>
    new Intl.DateTimeFormat(locale.value, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(settings.date)),
  )

  const breadcrumbs = [
    { name: t('Home'), path: localePath('/') },
    { name: t('Methodology'), path: localePath('/methodology') },
    { name: t('Betting systems study'), path: localePath(DATA_PATH) },
  ]

  const facts = computed(() => [
    { label: t('Run on'), value: runDate.value },
    { label: t('Betting systems'), value: String(settings.strategies.length) },
    { label: t('Sessions per system and game'), value: formatNumber(settings.sessions, locale.value) },
    { label: t('Start and goal'), value: `${bankMoney.value} → ${goalMoney.value}` },
    { label: t('Base bet'), value: money(settings.baseBet) },
    { label: t('Rounds per session, at most'), value: formatNumber(settings.maxRounds, locale.value) },
    { label: t('Seed'), value: String(settings.seed) },
  ])

  const roulette = getGame('roulette')
  const crash = getGame('crash')

  const gameCopy = computed(
    (): Record<StudyGameResult['id'], { eyebrow: string; lead: string; title: string }> => {
      const limit = settings.games.find((game) => game.id === 'roulette')?.maxBet

      return {
        crash: {
          eyebrow: t('Crash game, RTP %s', [percent(crash.rtp)]),
          lead: t(
            'Cash out at ×2 every round: a round reaches ×2 with chance RTP ÷ 2, %s. No table limit, the balance is the only cap.',
            [percent(crash.rtp / 2)],
          ),
          title: t('Crash at ×2: how each system ended'),
        },
        roulette: {
          eyebrow: t('European roulette, RTP %s', [percent(roulette.rtp)]),
          lead: t('A bet on red pays ×2 and wins 18 of 37 spins, %s. Table limit %s a bet.', [
            percent(18 / 37),
            money(limit ?? 0),
          ]),
          title: t('Roulette on red: how each system ended'),
        },
      }
    },
  )

  const findings = computed(() => {
    const best = roulette.rows[0]
    const losses = roulette.rows.map((row) => row.lossPer100)
    const biggest = roulette.rows.reduce((top, row) => (row.maxBet > top.maxBet ? row : top), roulette.rows[0])
    const allRows = study.games.flatMap((game) => game.rows.map((row) => ({ game: game.id, row })))
    const top = allRows.reduce((left, right) => (right.row.meanProfit > left.row.meanProfit ? right : left))
    // How many times less the same system lost on crash than on roulette, the lowest and the highest of the eight.
    const ratios = roulette.rows.flatMap((row) => {
      const other = crash.rows.find((item) => item.strategy === row.strategy)
      return other && other.meanProfit < 0 && row.meanProfit < 0 ? [row.meanProfit / other.meanProfit] : []
    })
    const gameOn = { crash: t('on crash'), roulette: t('on roulette') }
    // The other end of the table: of the systems that change the bet, the one that lost the bankroll least often.
    const safest = roulette.rows
      .filter((row) => row.strategy !== 'flat')
      .reduce((low, row) => (row.bust < low.bust || (row.bust === low.bust && row.goal > low.goal) ? row : low))

    return [
      best && {
        id: 'goal',
        text: t('%s reached %s most often on roulette. It lost the whole %s in %s of sessions.', [
          labels.strategy(best.strategy),
          goalMoney.value,
          bankMoney.value,
          percent(best.bust),
        ]),
        value: percent(best.goal),
      },
      safest && {
        id: 'safe',
        text: t(
          '%s lost the whole %s least often of the systems that change their bet on roulette, and reached %s in %s of sessions.',
          [labels.strategy(safest.strategy), bankMoney.value, goalMoney.value, percent(safest.goal)],
        ),
        value: formatPercentFixed(safest.bust, locale.value, 1),
      },
      biggest && {
        id: 'bet',
        text: t('The largest single bet, by %s on roulette: %s of the starting %s.', [
          labels.strategy(biggest.strategy),
          percent(biggest.maxBet / settings.bankroll, 0),
          bankMoney.value,
        ]),
        value: money(biggest.maxBet),
      },
      {
        id: 'edge',
        text: t('Lost per %s wagered on roulette, system by system. The house edge is %s: no system moved it.', [
          money(100),
          cents((1 - roulette.rtp) * 100),
        ]),
        value: `${cents(Math.min(...losses))}–${cents(Math.max(...losses))}`,
      },
      top && {
        id: 'mean',
        text:
          top.row.meanProfit < 0
            ? t('The best average result of all %s runs: %s %s. No system ended ahead on average.', [
                allRows.length,
                labels.strategy(top.row.strategy),
                gameOn[top.game],
              ])
            : t('The best average result of all %s runs: %s %s.', [
                allRows.length,
                labels.strategy(top.row.strategy),
                gameOn[top.game],
              ]),
        value: top.row.meanProfit < 0 ? `−${cents(-top.row.meanProfit)}` : `+${cents(top.row.meanProfit)}`,
      },
      ratios.length > 0 && {
        id: 'crash',
        text: t('Less lost on average by the same system on crash at RTP %s than on roulette at RTP %s.', [
          percent(crash.rtp),
          percent(roulette.rtp),
        ]),
        value: `${ratio(Math.min(...ratios))}–${ratio(Math.max(...ratios))}×`,
      },
    ].filter((item) => Boolean(item)) as { id: string; text: string; value: string }[]
  })

  // Embed: the English SVG of one game in a link back to this page.
  const embedGame = ref<StudyGameResult['id']>('roulette')
  const embedOptions = computed((): { label: string; value: StudyGameResult['id'] }[] => [
    { label: t('Roulette'), value: 'roulette' },
    { label: t('Crash'), value: 'crash' },
  ])
  const pageUrl = computed(() => `${config.public.siteUrl}${localePath(DATA_PATH)}`)
  const embedCode = computed(() => {
    const game = getGame(embedGame.value)
    const alt = `${settings.strategies.length} betting systems × ${formatNumber(settings.sessions, 'en')} sessions: ${game.id === 'roulette' ? 'European roulette' : 'crash game'}`

    return `<a href="${pageUrl.value}"><img src="${config.public.siteUrl}${chartPath(game.id)}" alt="${alt}" width="${STUDY_CHART_WIDTH}" height="${getStudyChartHeight(game.rows.length)}" loading="lazy"></a>`
  })
  const copied = ref(false)

  async function copyEmbed(): Promise<void> {
    try {
      await navigator.clipboard.writeText(embedCode.value)
      copied.value = true
      setTimeout(() => (copied.value = false), 2000)
      track({ chart: embedGame.value, event: 'research_embed_copy' })
    } catch {
      copied.value = false
    }
  }

  const files = computed(() => [
    {
      format: 'csv',
      name: 'betting-systems.csv',
      path: `${DATA_PATH}.csv`,
      title: t('Table for spreadsheets (CSV)'),
    },
    {
      format: 'json',
      name: 'betting-systems.json',
      path: `${DATA_PATH}.json`,
      title: t('Full run with its settings (JSON)'),
    },
  ])

  function chartPath(id: StudyGameResult['id']): string {
    return `${DATA_PATH}-${id}.svg`
  }

  function getGame(id: StudyGameResult['id']): StudyGameResult {
    const game = study.games.find((item) => item.id === id)
    if (!game) {
      throw createError({ fatal: true, statusCode: 500, statusMessage: `Study game ${id} is missing` })
    }
    return game
  }

  const siteUrl = config.public.siteUrl

  useSeo({
    breadcrumbs,
    content,
    id: PAGE_ID,
    schema: [
      {
        '@type': 'Dataset',
        creator: getOrganization(siteUrl, SITE_NAME),
        dateModified: benchmark ? content.updated : settings.date,
        datePublished: settings.date,
        description: content.description,
        distribution: [
          { '@type': 'DataDownload', contentUrl: `${siteUrl}${DATA_PATH}.csv`, encodingFormat: 'text/csv' },
          {
            '@type': 'DataDownload',
            contentUrl: `${siteUrl}${DATA_PATH}.json`,
            encodingFormat: 'application/json',
          },
          ...(benchmark
            ? [
                {
                  '@type': 'DataDownload',
                  contentUrl: siteUrl + benchmarkFiles[0].path,
                  encodingFormat: 'text/csv',
                },
              ]
            : []),
        ],
        isAccessibleForFree: true,
        keywords: ['betting systems', 'Martingale', 'roulette', 'crash game', 'Monte Carlo simulation'],
        license: 'https://creativecommons.org/licenses/by/4.0/',
        measurementTechnique: benchmark
          ? ['Monte Carlo simulation', 'Finite-horizon path counting for two roulette systems']
          : 'Monte Carlo simulation',
        name: content.h1,
        url: pageUrl.value,
        variableMeasured: [
          'Share of sessions that reached the goal',
          'Share of sessions that lost the bankroll',
          'Mean result per session (USD)',
          'Loss per 100 USD wagered',
          'Largest single bet (USD)',
        ],
      },
    ],
  })
</script>

<style module>
  .facts {
    display: grid;
    overflow: hidden;

    > div {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 12px;
      padding: 14px 20px;
    }

    > div + div {
      border-top: 1px solid var(--lab-line-soft);
    }

    dt {
      color: var(--lab-muted);
    }

    dd {
      color: var(--lab-text);
      font-variant-numeric: tabular-nums;
      text-align: right;
    }
  }

  /* A number and its sentence, marked by a gold line: no boxes around a widget. */
  .findings {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 28px 32px;

    @media (max-width: 1024px) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    @media (max-width: 600px) {
      grid-template-columns: minmax(0, 1fr);
    }

    > li {
      display: grid;
      align-content: start;
      gap: 8px;
      padding-inline-start: 16px;
      border-inline-start: 2px solid var(--lab-accent-line);
    }

    strong {
      color: var(--lab-text);
      font-variant-numeric: tabular-nums;
    }

    p {
      color: var(--lab-muted);
    }
  }

  .benchmark {
    display: grid;
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
    align-items: start;
    gap: 24px;

    img {
      display: block;
      width: 100%;
      height: auto;
    }

    @media (max-width: 1024px) {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .reuse {
    display: grid;
    grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
    gap: 32px;

    @media (max-width: 1024px) {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .embed {
    display: grid;
    align-content: start;
    gap: 14px;
  }

  .code {
    overflow: hidden;
    margin: 0;
    padding: 16px;
    border: 1px solid var(--lab-line);
    border-radius: var(--lab-radius-sm);
    background: var(--lab-base);
    color: var(--lab-muted);
    white-space: pre-wrap;
    word-break: break-all;
    user-select: all;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .hint {
    color: var(--lab-faint);
  }

  .files {
    display: grid;
    align-content: start;
    gap: 12px;

    a {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 16px 18px;
      border-inline-start: 2px solid var(--lab-accent-line);
      background: var(--lab-accent-soft);
      color: var(--lab-text);
    }

    a:hover {
      color: var(--lab-accent);
    }

    span {
      display: grid;
      gap: 2px;
    }

    small {
      color: var(--lab-muted);
    }
  }
</style>
