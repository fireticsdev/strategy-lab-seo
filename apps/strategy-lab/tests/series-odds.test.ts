import { describe, expect, it } from 'vitest'

import { rouletteBalance, trialOdds } from '../utils/series-odds'

describe('independent trials', () => {
  it('counts a single edge, without adding its mirror', () => {
    expect(trialOdds(1 / 65536, 100).hit).toBeCloseTo(1 - (65535 / 65536) ** 100, 13)
    expect(trialOdds(0.5, 100).miss).toBeCloseTo(2 ** -100, 40)
    expect(trialOdds(0, 1).miss).toBe(1)
    expect(trialOdds(1, 1).hit).toBe(1)
    expect(() => trialOdds(0.2, 0)).toThrow()
    expect(() => trialOdds(Number.NaN, 5)).toThrow()
  })

  it('distinguishes a winning spin from a profitable series', () => {
    expect(rouletteBalance(2, 1).ahead).toBeCloseTo(18 / 37, 12)
    expect(rouletteBalance(2, 2).even).toBeCloseTo((2 * 18 * 19) / 37 ** 2, 12)
    expect(rouletteBalance(36, 10).ahead).toBeCloseTo(1 - (36 / 37) ** 10, 12)
    expect(rouletteBalance(3, 10).even).toBe(0)
    expect(() => rouletteBalance(2, 101)).toThrow()
  })

  it('accounts for every outcome', () => {
    for (const payout of [2, 3, 36]) {
      for (let n = 1; n <= 100; n += 1) {
        const { ahead, behind, even } = rouletteBalance(payout, n)
        expect(ahead + behind + even).toBeCloseTo(1, 12)
      }
    }
  })
})
