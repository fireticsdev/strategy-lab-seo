import { describe, expect, it } from 'vitest'

import { simulateWagering, wageringSpins, wageringTurnover } from '../utils/sim/slot'

describe('wagering spin counts', () => {
  it('uses the eligible fraction once for both bases and rounds up the final stake', () => {
    const terms = { base: 'bonus' as const, bonus: 100, contribution: 20, deposit: 100, multiplier: 35 }
    expect(wageringTurnover(terms)).toBe(17500)
    expect(wageringTurnover({ ...terms, base: 'both' })).toBe(35000)
    expect(wageringTurnover({ ...terms, contribution: 100 })).toBe(3500)
    expect(wageringSpins(wageringTurnover(terms), 3)).toBe(5834)
    expect(() => wageringTurnover({ ...terms, contribution: 0 })).toThrow()
  })

  it('keeps a whole number of local stakes after a round trip through USD', () => {
    for (const rate of [44.9874, 1, 0.89, 100.125]) {
      expect(wageringSpins((4500 / rate) * 40, 45 / rate)).toBe(4000)
      expect(wageringSpins(((4500 + 4500) / rate) * 40, 45 / rate)).toBe(8000)
    }
    expect(wageringSpins(180000.01, 45)).toBe(4001)
    expect(wageringSpins(0.01, 1)).toBe(1)
    expect(() => wageringSpins(100, 0)).toThrow()
  })

  it('runs the same number of spins for fractional and whole units', () => {
    const settings = { rtp: 0.96, seed: 20261209, sessions: 1000, volatility: 'medium' as const }
    const decimal = simulateWagering({ ...settings, bet: 0.1, startBalance: 2, turnover: 10 })
    const whole = simulateWagering({ ...settings, bet: 1, startBalance: 20, turnover: 100 })
    expect(decimal.completedShare).toEqual(whole.completedShare)
    expect(Math.abs(decimal.meanCashout - whole.meanCashout / 10)).toBeLessThan(0.006)
  })
})
