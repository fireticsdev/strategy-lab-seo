import { describe, expect, it } from 'vitest'

import { ALL_TACTICS } from '../data/lab'
import { DEMO_BUDGET, playDemo } from '../utils/tactic-demo'

// The owner's rule for the strategy demos: every demo shows the rule at work (a loss and a win) and ends on a
// win, ahead of the budget.
describe('strategy demos', () => {
  for (const tactic of ALL_TACTICS) {
    it(`${tactic} shows a loss and ends on a win, ahead`, () => {
      const rounds = playDemo(tactic)
      expect(rounds.some((round) => !round.won)).toBe(true)
      expect(rounds.at(-1)?.won).toBe(true)
      expect((rounds.at(-1)?.balance ?? 0) - DEMO_BUDGET).toBeGreaterThan(0)
    })
  }
})
