// Bets the predictor can put in a round of each game, grouped by risk: green (a safe bet that often wins), yellow
// (a medium payout) and red (a long shot, not recommended). Every plan mixes them (PLAN_TIERS), so a forecast never
// pretends that all rounds are safe. Roulette bets of one type have the same odds whatever the numbers, so the
// numbers of a round are picked by the forecast seed (getRouletteSpot): the side is not a prediction.
import { type SimTarget } from '../utils/sim/games'
import { createRng } from '../utils/sim/rng'
import { type LabGame } from './lab'

export type BetTier = 'bad' | 'fair' | 'good'

export interface PredictorBet {
  id: string
  /** Payout multiplier of a hit; for Plinko the bet is a risk level and the payout is the slot's. */
  multiplier: number
  plinko?: 'high' | 'low' | 'medium'
  roulette?: RouletteType
  target: SimTarget
  tier: BetTier
}

/** A roulette bet with its numbers: a column (1–3) of the dozen type, or a side of an even-money bet. */
export interface RouletteSpot {
  column?: number
  numbers: number[]
  side?: (typeof EVEN_SIDES)[number]
  type: RouletteType
}

export type RouletteType = 'corner' | 'dozen' | 'even' | 'sixline' | 'split' | 'straight' | 'street'

/** Rounds of each tier in a 10-round plan. */
export const PLAN_TIERS: Record<BetTier, number> = { bad: 2, fair: 3, good: 5 }
/** A forecast: the rounds it plans, the times it plays them for every strategy, the sample rounds of the model it shows first. */
export const FORECAST_ROUNDS = 10
export const FORECAST_RUNS = 10_000
export const FORECAST_HISTORY = 60

const CASHOUTS: [number, BetTier][] = [
  [1.2, 'good'],
  [1.5, 'good'],
  [2, 'fair'],
  [3, 'fair'],
  [5, 'bad'],
  [10, 'bad'],
]

const ROULETTE: [RouletteType, number, BetTier][] = [
  ['even', 2, 'good'],
  ['dozen', 3, 'fair'],
  ['sixline', 6, 'fair'],
  ['corner', 9, 'bad'],
  ['street', 12, 'bad'],
  ['split', 18, 'bad'],
  ['straight', 36, 'bad'],
]

const PLINKO: ['high' | 'low' | 'medium', BetTier][] = [
  ['low', 'good'],
  ['medium', 'fair'],
  ['high', 'bad'],
]

const EVEN_SIDES = ['red', 'black', 'odd', 'even', 'low', 'high'] as const

/** The bets of the game at its RTP (0..1). */
export function getPredictorBets(game: LabGame, rtp: number): PredictorBet[] {
  if (game.round === 'plinko') {
    return PLINKO.map(([risk, tier]) => ({
      id: risk,
      multiplier: 0,
      plinko: risk,
      target: { game: 'plinko', risk, rows: 12, rtp },
      tier,
    }))
  }
  if (game.round === 'roulette') {
    return ROULETTE.map(([type, multiplier, tier]) => ({
      id: type,
      multiplier,
      roulette: type,
      target: { cashout: multiplier, game: 'crash', rtp },
      tier,
    }))
  }
  return CASHOUTS.map(([multiplier, tier]) => ({
    id: `x${multiplier}`,
    multiplier,
    target: { cashout: multiplier, game: 'crash', rtp },
    tier,
  }))
}

/** Numbers of a roulette bet of this type, picked by the seed: every spot of a type has the same odds. */
export function getRouletteSpot(type: RouletteType, seed: number): RouletteSpot {
  const rng = createRng(seed)
  const pick = (count: number): number => Math.min(count - 1, Math.floor(rng() * count))
  switch (type) {
    case 'corner': {
      const starts = Array.from({ length: 32 }, (_, index) => index + 1).filter((value) => value % 3 !== 0)
      const start = starts[pick(starts.length)] ?? 1
      return { numbers: [start, start + 1, start + 3, start + 4], type }
    }
    case 'dozen': {
      const index = pick(6)
      return index < 3
        ? { numbers: range(index * 12 + 1, 12), type }
        : { column: index - 2, numbers: range(index - 2, 12, 3), type }
    }
    case 'even':
      return { numbers: [], side: EVEN_SIDES[pick(EVEN_SIDES.length)] ?? 'red', type }
    case 'sixline': {
      const start = pick(11) * 3 + 1
      return { numbers: range(start, 6), type }
    }
    case 'split': {
      const start = pick(33) + 1
      const across = start % 3 !== 0 && rng() < 0.5
      return { numbers: [start, across ? start + 1 : start + 3], type }
    }
    case 'straight':
      return { numbers: [pick(37)], type }
    case 'street': {
      const start = pick(12) * 3 + 1
      return { numbers: range(start, 3), type }
    }
    // no default
  }
}

function range(start: number, count: number, step = 1): number[] {
  return Array.from({ length: count }, (_, index) => start + index * step)
}
