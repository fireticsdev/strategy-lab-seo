import { trialOdds } from './series-odds'
import { getCashoutChance } from './sim/games'

/** Fixed one-unit stakes. Accumulate both tails directly, even for extreme cash-outs. */
export function fixedStakeBalance(
  payout: number,
  rounds: number,
  p: number,
): { ahead: number; behind: number; even: number } {
  if (
    !(payout > 1 && Number.isFinite(payout) && p >= 0 && p <= 1) ||
    !Number.isInteger(rounds) ||
    rounds < 1 ||
    rounds > 100
  ) {
    throw new RangeError('Invalid fixed-stake series')
  }
  const mass = new Float64Array(rounds + 1)
  mass[0] = 1
  for (let n = 1; n <= rounds; n++) {
    for (let k = n; k >= 0; k--) {
      mass[k] = (mass[k] ?? 0) * (1 - p) + (mass[k - 1] ?? 0) * p
    }
  }
  const result = { ahead: 0, behind: 0, even: 0 }
  mass.forEach((probability, hits) => {
    const net = hits * payout - rounds
    // A decimal multiplier may land a few floating point ulps away from an exact tie.
    if (Math.abs(net) <= 4 * Number.EPSILON * rounds) {
      result.even += probability
    } else {
      result[net > 0 ? 'ahead' : 'behind'] += probability
    }
  })
  return result
}

/** Two exits on the same flight share one crash point. Equal targets have no middle outcome. */
export function flightOutcomes(
  first: number,
  second: number,
  rtp: number,
): { both: number; lowerOnly: number; neither: number } {
  if (![first, second].every((x) => Number.isFinite(x) && x > 1) || !(rtp > 0 && rtp <= 1)) {
    throw new RangeError('Invalid flight parameters')
  }
  const lower = getCashoutChance(Math.min(first, second), rtp)
  const both = getCashoutChance(Math.max(first, second), rtp)
  return { both, lowerOnly: lower - both, neither: 1 - lower }
}

/** Condition on having survived every pick up to the current target. */
export function nextTile(mines: number, opened: number): { left: number; safe: number; survival: number } {
  if (
    !Number.isInteger(mines) ||
    !Number.isInteger(opened) ||
    mines < 1 ||
    mines > 24 ||
    opened < 0 ||
    opened > 25 - mines
  ) {
    throw new RangeError('Invalid Mines board')
  }
  const left = 25 - opened
  return { left, safe: left - mines, survival: (left - mines) / left }
}

/** Mirror the selected slot only once. The centre has no distinct partner. */
export function pairedSlots(
  probabilities: number[],
  index: number,
  drops: number,
): { chance: number; hit: number; median: number; mirror: number } {
  const mirror = probabilities.length - 1 - index
  const selected = probabilities[index]
  const other = probabilities[mirror]
  if (selected === undefined || other === undefined) {
    throw new RangeError('Invalid slot')
  }
  const chance = selected + (mirror === index ? 0 : other)
  return {
    chance,
    hit: trialOdds(chance, drops).hit,
    median: Math.ceil(Math.log(0.5) / Math.log1p(-chance)),
    mirror,
  }
}
