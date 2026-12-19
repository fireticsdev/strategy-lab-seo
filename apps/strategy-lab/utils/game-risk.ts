import { getCashoutChance } from './sim/games'

/** Conditional probability for two nested thresholds in the fixed-RTP model. */
export function checkpointOdds(
  earlier: number,
  later: number,
  rtp: number,
): { conditional: number; fail: number; first: number; last: number } {
  if (!(earlier > 1 && later > earlier && Number.isFinite(later) && rtp > 0 && rtp <= 1)) {
    throw new RangeError('Invalid checkpoint interval')
  }
  const first = getCashoutChance(earlier, rtp)
  const last = getCashoutChance(later, rtp)
  const conditional = last / first
  return { conditional, fail: 1 - conditional, first, last }
}

/** Ideal gross multiplier before any provider-specific rounding or thresholds. */
export function diceOdds(
  percent: number,
  rtp: number,
): { fair: number; loss: number; misses: number; payout: number } {
  if (!(percent >= 1 && percent <= 95 && rtp >= 0.95 && rtp <= 1)) {
    throw new RangeError('Invalid dice odds')
  }
  const chance = percent / 100
  return { fair: 1 / chance, loss: 100 * (1 - rtp), misses: (1 - chance) ** 10, payout: rtp / chance }
}
