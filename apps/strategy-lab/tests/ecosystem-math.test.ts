import { describe, expect, it } from 'vitest'

import { getDefaultConfig } from '../data/presets'
import { drawProbability } from '../utils/sim/draw'
import { createSimulation } from '../utils/sim/run'

describe('catalogue tools', () => {
  it('uses all session balances once in shared comparison bins', () => {
    const simulation = createSimulation({ ...getDefaultConfig('roulette', 'flat'), sessions: 100 })
    simulation.runBatch(100)
    const buckets = simulation.countFinalBalances([0, 100, 150])
    expect(buckets).toHaveLength(4)
    expect(buckets[0]).toBe(0)
    expect(buckets.reduce((total, count) => total + count, 0)).toBe(100)
  })

  it('models Mines draws without replacement', () => {
    expect(drawProbability(25, 3, 1, 0)).toBeCloseTo(22 / 25)
    expect(drawProbability(25, 3, 2, 0)).toBeCloseTo((22 / 25) * (21 / 24))
    expect(drawProbability(25, 3, 23, 0)).toBe(0)
    const distribution = Array.from({ length: 4 }, (_, hits) => drawProbability(25, 3, 5, hits))
    expect(distribution.reduce((sum, value) => sum + value, 0)).toBeCloseTo(1)
  })
})
