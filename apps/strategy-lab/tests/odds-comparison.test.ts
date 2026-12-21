import { describe, expect, it } from 'vitest'

import { fixedStakeBalance, flightOutcomes, nextTile, pairedSlots } from '../utils/odds-comparison'
import { rouletteBalance, trialOdds } from '../utils/series-odds'
import { drawProbability } from '../utils/sim/draw'
import { getPlinkoTable } from '../utils/sim/games'

describe('worked calculator examples', () => {
  it('partitions a single flight, including reversed and identical exits', () => {
    const flight = flightOutcomes(2, 5, 0.97)
    expect(flight.both).toBeCloseTo(0.194)
    expect(flight.lowerOnly).toBeCloseTo(0.291)
    expect(flight.neither).toBeCloseTo(0.515)
    expect(flightOutcomes(5, 2, 0.97)).toEqual(flight)
    expect(flightOutcomes(2, 2, 0.97).lowerOnly).toBe(0)
    expect(() => flightOutcomes(0, 2, 0.97)).toThrow()
  })

  it('counts one 10× cash-out in ten rounds as a tie', () => {
    const balance = fixedStakeBalance(10, 10, 0.099)
    expect(balance.behind).toBeCloseTo(0.901 ** 10, 12)
    expect(balance.even).toBeCloseTo(10 * 0.099 * 0.901 ** 9, 12)
    expect(balance.ahead).toBeCloseTo(1 - balance.even - balance.behind, 12)
    expect(fixedStakeBalance(1.01, 100, 0.99 / 1.01).ahead).toBeCloseTo((0.99 / 1.01) ** 100, 12)
    expect(fixedStakeBalance(1.5, 10, 0.66).even).toBe(0)
    expect(() => fixedStakeBalance(2, 101, 0.5)).toThrow()
  })

  it('agrees with the single-zero calculation and measures the extra pocket', () => {
    for (const payout of [2, 3, 36]) {
      for (const n of [1, 10, 50, 100]) {
        const single = fixedStakeBalance(payout, n, 36 / payout / 37)
        const double = fixedStakeBalance(payout, n, 36 / payout / 38)
        expect(single.ahead).toBeCloseTo(rouletteBalance(payout, n).ahead, 12)
        expect(double.ahead).toBeLessThan(single.ahead)
        expect(double.ahead + double.even + double.behind).toBeCloseTo(1, 12)
      }
    }
  })

  it('reproduces the full Mines draw from conditional steps', () => {
    for (let mines = 1; mines <= 24; mines++) {
      let p = 1
      for (let tiles = 0; tiles <= 25 - mines; tiles++) {
        expect(p).toBeCloseTo(drawProbability(25, mines, tiles, 0), 12)
        p *= nextTile(mines, tiles).survival
      }
      expect(p).toBe(0)
    }
    expect(() => nextTile(3, 23)).toThrow()
  })

  it('counts the centre once and finds the first drop count over the median', () => {
    for (const rows of [8, 12, 16] as const) {
      const { probabilities } = getPlinkoTable(rows, 'medium')
      const pair = pairedSlots(probabilities, 0, 100)
      expect(pair.chance).toBe(2 / 2 ** rows)
      expect(pair).toEqual({ ...pairedSlots(probabilities, rows, 100), mirror: rows })
      expect(pairedSlots(probabilities, rows / 2, 10).chance).toBe(probabilities[rows / 2])
      expect(trialOdds(pair.chance, pair.median - 1).hit).toBeLessThan(0.5)
      expect(trialOdds(pair.chance, pair.median).hit).toBeGreaterThanOrEqual(0.5)
    }
  })
})
