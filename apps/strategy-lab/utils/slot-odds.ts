import type { getPlinkoTable } from './sim/games'

/** Slot indices start at zero on the left. Each of the 2^rows paths has equal probability. */
export function plinkoSlot(
  table: ReturnType<typeof getPlinkoTable>,
  index: number,
): { chance: number; paths: number; payout: number } {
  const chance = table.probabilities[index]
  const payout = table.multipliers[index]
  if (chance === undefined || payout === undefined) {
    throw new RangeError('Invalid Plinko slot')
  }
  return { chance, paths: chance * 2 ** (table.probabilities.length - 1), payout }
}
