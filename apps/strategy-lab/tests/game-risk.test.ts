import { describe, expect, it } from 'vitest'

import { getPrimary, LAB_GAMES } from '../data/lab'
import { checkpointOdds, diceOdds } from '../utils/game-risk'

describe('Dice and Chicken Road examples', () => {
  it('agrees with the default 100-roll example', () => {
    const result = diceOdds(50, getPrimary(LAB_GAMES.dice).rtp)
    expect(result.fair).toBe(2)
    expect(result.loss).toBeCloseTo(3)
    expect(result.payout * 50).toBeCloseTo(97)
    expect(result.misses).toBeCloseTo(1 / 1024, 12)
    expect(diceOdds(19.4, 0.97).payout).toBeCloseTo(5)
    expect(() => diceOdds(0, 0.97)).toThrow()
  })

  it('conditions on rounds that reached the first checkpoint', () => {
    const result = checkpointOdds(2, 5, getPrimary(LAB_GAMES['chicken-road']).rtp)
    expect(result.first).toBeCloseTo(0.49)
    expect(result.last).toBeCloseTo(0.196)
    expect(result.fail).toBeCloseTo(0.6)
    expect(result.conditional * result.first).toBeCloseTo(result.last)
    expect(checkpointOdds(1.5, 3, 0.98).conditional).toBeCloseTo(0.5)
    expect(() => checkpointOdds(3, 2, 0.98)).toThrow()
  })
})
