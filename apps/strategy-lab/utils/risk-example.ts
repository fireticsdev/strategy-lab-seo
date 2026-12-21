import { trialOdds } from './series-odds'

/** One-unit progression on red, single zero, no table limit. Probability is for the first n spins. */
export function martingaleExposure(losses: number): { cost: number; next: number; probability: number } {
  if (!Number.isInteger(losses) || losses < 1 || losses > 12) {
    throw new RangeError('Invalid streak length')
  }
  const next = 2 ** losses
  return { cost: next - 1, next, probability: (19 / 37) ** losses }
}

/** Hits in a fixed block of 10 independent flights. Compare with selecting the best of 20 such blocks. */
export function signalOdds(minimum: number, p: number): { block: number; selected: number } {
  if (!Number.isInteger(minimum) || minimum < 1 || minimum > 10 || !(p >= 0 && p <= 1)) {
    throw new RangeError('Invalid hit count or probability')
  }
  let block = 0
  let combinations = 1
  for (let hits = 10; hits >= minimum; hits--) {
    block += combinations * p ** hits * (1 - p) ** (10 - hits)
    combinations = (combinations * hits) / (11 - hits)
  }
  block = Math.min(1, block)
  return { block, selected: trialOdds(block, 20).hit }
}
