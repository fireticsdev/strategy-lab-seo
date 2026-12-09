// The demo run of a betting system, shared by the strategy guide (components/TacticGuide) and the strategy sheet
// (components/TacticSheet): the system's own bets from the code the simulations use (utils/sim/strategies.ts),
// fed a fixed run of wins and losses of an even-money bet, picked so the rule shows within 8 rounds.
import type { StrategyId } from '../data/site'

import { createBettor } from './sim/strategies'

export interface GuideRound {
  balance: number
  bet: number
  /** The round closed a cycle: Labouchère line cleared, Oscar's Grind at +1 unit. */
  closes: boolean
  /** Bet the system asks for after this round. */
  next: number
  won: boolean
}

/** One unit in USD, and the demo budget. */
export const DEMO_BASE = 1
export const DEMO_BUDGET = 100
/** Labouchère line 1-2-3-4: clearing it wins its sum. */
const DEMO_LINE_TOTAL = 10

/**
 * Wins and losses for each demo, picked so the rule shows within 8 rounds and the run ends on a win, ahead of
 * the budget: the demo shows how the system is meant to play out. The risk is in the simulated numbers next to
 * it (tests/demo.test.ts keeps every script ahead and on a win).
 */
export const DEMO_SCRIPTS: Record<StrategyId, boolean[]> = {
  dalembert: [false, false, true, false, true, true, false, true],
  fibonacci: [false, false, false, false, true, true, true, true],
  flat: [true, false, true, true, false, true, false, true],
  labouchere: [true, false, true, true, false, true, true, true],
  martingale: [false, false, false, true, false, true, true, true],
  'one-three-two-six': [true, true, true, true, false, true, true, true],
  'oscars-grind': [false, false, false, true, false, true, true, true],
  paroli: [true, true, true, false, true, false, true, true],
}

/** The demo run: the system's own bets over the scripted wins and losses of an even-money bet. */
export function playDemo(tactic: StrategyId): GuideRound[] {
  const bettor = createBettor(tactic, DEMO_BASE)
  let balance = DEMO_BUDGET
  let cycle = 0
  return DEMO_SCRIPTS[tactic].map((won) => {
    const bet = bettor.nextBet()
    const profit = won ? bet : -bet
    bettor.settle(won ? 'win' : 'loss', profit)
    balance += profit
    cycle += profit
    const closes =
      (tactic === 'labouchere' && cycle >= DEMO_LINE_TOTAL) || (tactic === 'oscars-grind' && cycle >= DEMO_BASE)
    if (closes) {
      cycle = 0
    }
    return { balance, bet, closes, next: bettor.nextBet(), won }
  })
}
