// The systems study, run once per server process (about a second) and shared by its data files and the page, which
// fetches /research/betting-systems.json. The files are prerendered, so a deployed site serves them as static files.
import type { StrategyId } from '../../data/site'

import { SYSTEMS_STUDY } from '../../data/research'
import { formatNumber, formatPercent, formatPercentFixed } from '../../utils/format'
import { renderStudyChart } from '../../utils/research-chart'
import { runStudy, type StudyGameResult, type StudyResult } from '../../utils/sim/research'

let systemsStudy: StudyResult | undefined

export function getSystemsStudy(): StudyResult {
  systemsStudy ??= runStudy(SYSTEMS_STUDY)

  return systemsStudy
}

/** English names of the systems in the embedded chart and the CSV, as the English UI shows them. */
const STRATEGY_NAMES: Record<StrategyId, string> = {
  dalembert: "D'Alembert",
  fibonacci: 'Fibonacci',
  flat: 'Flat betting',
  labouchere: 'Labouchère',
  martingale: 'Martingale',
  'one-three-two-six': '1-3-2-6',
  'oscars-grind': "Oscar's Grind",
  paroli: 'Paroli',
}

/** The chart other sites embed: English, with the study page as the source line. */
export function renderEmbedChart(gameId: StudyGameResult['id'], siteUrl: string): string {
  const study = getSystemsStudy()
  const game = study.games.find((item) => item.id === gameId)
  if (!game) {
    throw createError({ statusCode: 404 })
  }
  const settings = study.settings
  const money = (value: number): string => `$${formatNumber(value, 'en')}`
  const host = siteUrl.replace(/^https?:\/\//, '')
  const rules = `RTP ${formatPercent(game.rtp, 'en', 1)} · ${money(settings.baseBet)} bets · up to ${settings.maxRounds} rounds · seed ${settings.seed}`

  return renderStudyChart(game, {
    bust: `Lost the ${money(settings.bankroll)}`,
    goal: `Reached ${money(settings.bankroll + settings.goal)}`,
    out: `Short after ${settings.maxRounds} rounds`,
    source: `Source: ${host}/${settings.id}`,
    strategy: (id) => STRATEGY_NAMES[id],
    subtitle: game.id === 'roulette' ? `European roulette, red · ${rules}` : `Crash game, cash-out ×2 · ${rules}`,
    title: `${settings.strategies.length} betting systems × ${formatNumber(settings.sessions, 'en')} sessions: who turns ${money(settings.bankroll)} into ${money(settings.bankroll + settings.goal)}?`,
    value: (share) => formatPercentFixed(share, 'en', 1),
  })
}

/** One line per game and system, for spreadsheets: shares 0..1, money in US dollars. */
export function renderStudyCsv(): string {
  const study = getSystemsStudy()
  const header = [
    'game',
    'rtp',
    'system',
    'sessions',
    'reached_goal',
    'reached_goal_ci95_low',
    'reached_goal_ci95_high',
    'lost_bankroll',
    'short_at_round_limit',
    'mean_result_usd',
    'expected_result_usd',
    'median_final_balance_usd',
    'mean_wagered_usd',
    'loss_per_100_wagered_usd',
    'largest_bet_usd',
    'mean_rounds',
  ]
  const lines = study.games.flatMap((game) =>
    game.rows.map((row) =>
      [
        game.id,
        game.rtp.toFixed(4),
        STRATEGY_NAMES[row.strategy],
        String(study.settings.sessions),
        row.goal.toFixed(4),
        row.goalLow.toFixed(4),
        row.goalHigh.toFixed(4),
        row.bust.toFixed(4),
        row.out.toFixed(4),
        row.meanProfit.toFixed(2),
        row.expectedProfit.toFixed(2),
        row.medianFinal.toFixed(2),
        row.meanWagered.toFixed(2),
        row.lossPer100.toFixed(2),
        row.maxBet.toFixed(2),
        row.meanRounds.toFixed(1),
      ]
        .map((cell) => (/[",]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell))
        .join(','),
    ),
  )

  return `${[header.join(','), ...lines].join('\n')}\n`
}
