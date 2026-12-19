/** European roulette. Gross payouts include the stake, so k hits return k × payout units. */
export function rouletteBalance(payout: number, spins: number): { ahead: number; behind: number; even: number } {
  if (![2, 3, 36].includes(payout) || !Number.isInteger(spins) || spins < 1 || spins > 100) {
    throw new RangeError('Invalid roulette payout or spin count')
  }
  const p = 36 / payout / 37
  let mass = (1 - p) ** spins
  const result = { ahead: 0, behind: 0, even: 0 }
  for (let hits = 0; hits <= spins; hits += 1) {
    const net = hits * payout - spins
    if (net === 0) {
      result.even += mass
    } else {
      result[net > 0 ? 'ahead' : 'behind'] += mass
    }
    mass *= ((spins - hits) / (hits + 1)) * (p / (1 - p))
  }
  return result
}

/** Independent attempts. Compute each tail directly to preserve rare probabilities. */
export function trialOdds(chance: number, trials: number): { hit: number; miss: number } {
  if (!(chance >= 0 && chance <= 1) || !Number.isSafeInteger(trials) || trials < 1) {
    throw new RangeError('Invalid chance or trial count')
  }
  const logMiss = trials * Math.log1p(-chance)
  return { hit: -Math.expm1(logMiss), miss: Math.exp(logMiss) }
}
