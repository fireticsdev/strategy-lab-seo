// What the same plan costs at another return to player. The expected result of any betting plan is
// −(1 − RTP) × amount wagered, whatever the tactic: used by the platform and mechanic comparisons.
import type { StrategyId } from '../../data/site'
import type { SimTarget } from './games'

import { runSimulation, type SimulationConfig, type SimulationSummary } from './run'
import { getGoalShare } from './stats'

/** One version of the same mechanic: an id the UI resolves (game or provider) and its return to player (0..1). */
export interface MechanicVersionInput {
  id: string
  rtp: number
}

/** Targets whose return to player can be set: the versions of one mechanic differ only in it. */
export type RtpTarget = Extract<SimTarget, { game: 'crash' | 'dice' | 'plinko' | 'slot' }>

/** One betting system on the same rounds as the others. */
export interface TacticResult {
  /** Share of sessions that lost the whole bankroll. */
  bustShare: number
  expectedProfit: number
  /** Share of sessions that met the goal (see getGoalShare). */
  goalShare: number
  profitableShare: number
  strategy: StrategyId
}

export interface VersionResult {
  /** Theoretical result of the plan at this RTP: −house edge × mean amount wagered. */
  expectedProfit: number
  /** Share of sessions that met the goal (see getGoalShare). */
  goalShare: number
  id: string
  /** Median balance change at the end of a session. */
  medianProfit: number
  /** Share of sessions that ended with more than the bankroll. */
  profitableShare: number
  /** What the version pays back per 100 units wagered over the long run. */
  returnedPer100: number
  rtp: number
}

/**
 * Plays several betting systems with the same bankroll, bets, limits, game and seed. Sorted by goal share,
 * best first; ties keep the cheaper system first.
 */
export function compareTactics(
  config: SimulationConfig<SimTarget>,
  strategies: readonly StrategyId[],
): TacticResult[] {
  return strategies
    .map((strategy) =>
      toTacticResult(strategy, runSimulation({ ...config, strategy }), config.takeProfit !== null),
    )
    .sort((left, right) => right.goalShare - left.goalShare || right.expectedProfit - left.expectedProfit)
}

/**
 * Plays the same plan (tactic, bankroll, bets, limits, seed) on several versions of one mechanic that differ
 * only in RTP, so the differences come from the RTP alone. Sorted by goal share, best first.
 */
export function compareVersions(
  config: SimulationConfig<RtpTarget>,
  versions: readonly MechanicVersionInput[],
): VersionResult[] {
  return versions
    .map((version) => {
      const summary = runSimulation({ ...config, target: { ...config.target, rtp: version.rtp } })
      return {
        expectedProfit: summary.expectedProfit,
        goalShare: getGoalShare(summary, config.takeProfit !== null),
        id: version.id,
        medianProfit: summary.final.median - summary.bankroll,
        profitableShare: summary.profitableShare,
        returnedPer100: version.rtp * 100,
        rtp: version.rtp,
      }
    })
    .sort((left, right) => right.goalShare - left.goalShare || right.rtp - left.rtp)
}

/** How many times the house edge at `rtp` is larger than at `reference` (both 0..1). 1 means the same. */
export function getEdgeRatio(rtp: number, reference: number): number {
  const edge = 1 - rtp
  const base = 1 - reference
  if (base <= 0) {
    return edge <= 0 ? 1 : Number.POSITIVE_INFINITY
  }
  return edge / base
}

/** Expected result of wagering `wagered` at return `rtp` (0..1): −house edge × amount wagered. */
export function getPlanCost(wagered: number, rtp: number): number {
  return -(1 - rtp) * wagered
}

export function toTacticResult(
  strategy: StrategyId,
  summary: SimulationSummary,
  hasTarget: boolean,
): TacticResult {
  return {
    bustShare: summary.sessionsDone > 0 ? summary.ends.bust / summary.sessionsDone : 0,
    expectedProfit: summary.expectedProfit,
    goalShare: getGoalShare(summary, hasTarget),
    profitableShare: summary.profitableShare,
    strategy,
  }
}
