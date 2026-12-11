// One item of a search (the pickers, the forecast, the daily tops): a plan run to its summary and the shares the
// tools rank by. The search worker runs the items one by one with a pace; the server runs the same function at once
// for the numbers printed into the HTML, so both give the same result for the same item.
import { type RtpTarget } from './compare'
import { runSimulation, type SimulationConfig } from './run'
import { getGoalShare } from './stats'

export interface SearchItem {
  config: SimulationConfig<RtpTarget>
  id: string
}

export interface SearchResult {
  bustShare: number
  expectedProfit: number
  /** Share of sessions that reached the take-profit; sessions that ended ahead when there is none. */
  goalShare: number
  id: string
  meanWagered: number
  medianProfit: number
  profitableShare: number
  rtp: number
}

export function runSearchItem(item: SearchItem): SearchResult {
  const summary = runSimulation(item.config)
  const sessions = Math.max(1, summary.sessionsDone)

  return {
    bustShare: summary.ends.bust / sessions,
    expectedProfit: summary.expectedProfit,
    goalShare: getGoalShare(summary, item.config.takeProfit !== null),
    id: item.id,
    meanWagered: summary.meanWagered,
    medianProfit: summary.final.median - summary.bankroll,
    profitableShare: summary.profitableShare,
    rtp: summary.rtp,
  }
}
