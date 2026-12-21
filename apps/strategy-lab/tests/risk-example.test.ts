import { describe, expect, it } from 'vitest'

import { martingaleExposure, signalOdds } from '../utils/risk-example'

describe('selection bias and loss exposure', () => {
  it('distinguishes a fixed block from a selected screenshot', () => {
    const p = 0.97 / 2
    const result = signalOdds(8, p)
    expect(result.block).toBeCloseTo(45 * p ** 8 * (1 - p) ** 2 + 10 * p ** 9 * (1 - p) + p ** 10, 12)
    expect(result.selected).toBeCloseTo(0.6010493843, 9)
    expect(signalOdds(10, p).block).toBeCloseTo(p ** 10, 12)
    expect(signalOdds(1, p).block).toBeCloseTo(1 - (1 - p) ** 10, 12)
    expect(signalOdds(10, 1).selected).toBe(1)
    expect(signalOdds(1, 0).selected).toBe(0)
    expect(() => signalOdds(11, p)).toThrow()
  })

  it('includes the zero among losses and separates the next stake', () => {
    expect(martingaleExposure(6)).toEqual({ cost: 63, next: 64, probability: (19 / 37) ** 6 })
    expect(martingaleExposure(7).cost).toBe(127)
    expect(martingaleExposure(12).cost).toBe(4095)
    expect(() => martingaleExposure(1.5)).toThrow()
  })
})
