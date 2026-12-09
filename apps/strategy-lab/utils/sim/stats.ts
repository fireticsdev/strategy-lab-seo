// Small statistics shared by the analysis: how sure a share is after n sessions, and which share to call "goal".
import type { SimulationSummary } from './run'

export interface Interval {
  high: number
  low: number
}

/** Share of sessions that met the plan's goal: the profit target when there is one, else ended ahead. */
export function getGoalShare(
  summary: Pick<SimulationSummary, 'ends' | 'profitableShare' | 'sessionsDone'>,
  hasTarget: boolean,
): number {
  if (!hasTarget) {
    return summary.profitableShare
  }
  return summary.sessionsDone > 0 ? summary.ends.takeProfit / summary.sessionsDone : 0
}

/**
 * 95% Wilson score interval for `successes` out of `trials`. Shown next to a live estimate: it narrows as the
 * analysis plays more sessions, which is the honest form of "the result is converging".
 */
export function getWilsonInterval(successes: number, trials: number, z = 1.96): Interval {
  if (trials <= 0) {
    return { high: 1, low: 0 }
  }
  const share = successes / trials
  const z2 = z * z
  const denominator = 1 + z2 / trials
  const centre = (share + z2 / (2 * trials)) / denominator
  const margin = (z * Math.sqrt((share * (1 - share)) / trials + z2 / (4 * trials * trials))) / denominator
  return { high: Math.min(1, centre + margin), low: Math.max(0, centre - margin) }
}
