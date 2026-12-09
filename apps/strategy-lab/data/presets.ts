import type { GameTarget } from '../utils/sim/games'
import type { SimulationConfig } from '../utils/sim/run'
import type { GameId, StrategyId } from './site'

// Default experiment per game and strategy. These numbers are what the SSG page shows before the visitor
// changes anything, so keep them realistic and the seed fixed.
export const DEFAULT_SEED = 20261209
export const DEFAULT_SESSIONS = 20_000

export const DEFAULT_TARGET: Record<GameId, GameTarget> = {
  crash: { cashout: 2, game: 'crash' },
  dice: { chance: 49.5, game: 'dice' },
  plinko: { game: 'plinko', risk: 'medium', rows: 12 },
  roulette: { bet: 'red', game: 'roulette' },
}

/** Default session goal: stop once 50 chips up (start 100). */
export const DEFAULT_TAKE_PROFIT = 50

export function getDefaultConfig(game: GameId, strategy: StrategyId): SimulationConfig {
  return {
    bankroll: 100,
    baseBet: 1,
    maxBet: game === 'roulette' ? 500 : null,
    maxRounds: 200,
    seed: DEFAULT_SEED,
    sessions: DEFAULT_SESSIONS,
    stopLoss: null,
    strategy,
    takeProfit: DEFAULT_TAKE_PROFIT,
    target: DEFAULT_TARGET[game],
  }
}
