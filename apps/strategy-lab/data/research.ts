// The site's data studies: every number on a study page comes from these settings run through utils/sim, with a
// fixed seed, so anyone with the same settings gets the same table. A study is dated by its run; changing a
// setting is a new run with a new date, not a silent edit.
import type { GameTarget } from '../utils/sim/games'

import { ALL_TACTICS } from './lab'
import { type StrategyId } from './site'

export interface StudyGame {
  /** Id used in the data files and the page. */
  id: 'crash' | 'roulette'
  /** Table limit in bets; null = none. */
  maxBet: null | number
  target: GameTarget
}

export interface StudySettings {
  bankroll: number
  baseBet: number
  /** Date of the run, ISO: shown on the page and in the Dataset markup. */
  date: string
  games: StudyGame[]
  /** Profit that ends a session as "reached the goal". */
  goal: number
  id: string
  maxRounds: number
  seed: number
  sessions: number
  strategies: readonly StrategyId[]
}

/**
 * «8 betting systems × 10,000 sessions»: who turns $100 into $150. European roulette on red (pays ×2, 18 of 37,
 * RTP 97.3%, a 500-bet table limit) and a crash game cashing out at ×2 (RTP 99%). Every system starts at $1 and
 * plays until it has $150, cannot cover the base bet, or has played 200 rounds.
 */
export const SYSTEMS_STUDY: StudySettings = {
  bankroll: 100,
  baseBet: 1,
  date: '2026-12-11',
  games: [
    { id: 'roulette', maxBet: 500, target: { bet: 'red', game: 'roulette' } },
    { id: 'crash', maxBet: null, target: { cashout: 2, game: 'crash', rtp: 0.99 } },
  ],
  goal: 50,
  id: 'research/betting-systems',
  maxRounds: 200,
  seed: 20_261_211,
  sessions: 10_000,
  strategies: ALL_TACTICS,
}
