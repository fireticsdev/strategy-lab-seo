// Game models. Each round returns a payout multiplier: 0 = stake lost, 2 = stake returned doubled.
// Crash, dice and plinko use a configurable house edge. TODO: confirm the edges and the plinko paytables
// with the Spinarium backend before launch; until then the UI labels plinko as a model table.
import type { Rng } from './rng'

import { createSlotModel, type Volatility } from './slot'

export interface GameModel {
  /** Best multiplier a single round can return. */
  maxMultiplier: number
  /** Payout multiplier for one round. */
  play: (rng: Rng) => number
  /** Return to player, 0..1. */
  rtp: number
  /** Probability that a round returns more than the stake. */
  winChance: number
}

export type GameTarget =
  | { bet: RouletteBet; game: 'roulette' }
  /** `rtp` (0..1) overrides the model's 1% edge, e.g. 0.97 for Aviator; Limbo has the same math. */
  | { cashout: number; game: 'crash'; rtp?: number }
  /** `rtp` (0..1) overrides the 1% edge, e.g. 0.97 for SPRIBE Dice. */
  | { chance: number; game: 'dice'; rtp?: number }
  /** `rtp` (0..1) rescales the same board to another return, e.g. 0.97 for SPRIBE Plinko. */
  | { game: 'plinko'; risk: PlinkoRisk; rows: PlinkoRows; rtp?: number }

export type PlinkoRisk = 'high' | 'low' | 'medium'

export type PlinkoRows = 8 | 12 | 16

export type RouletteBet = 'dozen' | 'red' | 'straight'
/** What the engine can simulate: a lab game or any slot. */
export type SimTarget = GameTarget | SlotTarget
/** Any slot, as the generic slot model at its published RTP (0..1) and volatility. */
export interface SlotTarget {
  game: 'slot'
  rtp: number
  volatility: Volatility
}

export const HOUSE_EDGE = {
  crash: 0.01,
  dice: 0.01,
  plinko: 0.01,
} as const

const ROULETTE_BETS: Record<RouletteBet, { numbers: number; payout: number }> = {
  dozen: { numbers: 12, payout: 3 },
  red: { numbers: 18, payout: 2 },
  straight: { numbers: 1, payout: 36 },
}

/** Ratio between the edge slot and the centre slot on a 16-row board, before scaling to the RTP. */
const PLINKO_SPREAD: Record<PlinkoRisk, { curve: number; spread: number }> = {
  high: { curve: 2.2, spread: 4000 },
  low: { curve: 1, spread: 30 },
  medium: { curve: 1.6, spread: 300 },
}

export function createGameModel(target: SimTarget): GameModel {
  switch (target.game) {
    case 'crash':
      return createCrash(target.cashout, target.rtp)
    case 'dice':
      return createDice(target.chance, target.rtp)
    case 'plinko':
      return createPlinko(target.rows, target.risk, target.rtp)
    case 'roulette':
      return createRoulette(target.bet)
    case 'slot':
      return createSlotModel(target.rtp, target.volatility)
    // no default
  }
}

/** Chance that a crash or Limbo round reaches `multiplier` when the game returns `rtp` (0..1): rtp / multiplier. */
export function getCashoutChance(multiplier: number, rtp: number): number {
  return Math.min(1, rtp / Math.max(1, multiplier))
}

export function getPlinkoTable(
  rows: PlinkoRows,
  risk: PlinkoRisk,
  rtp = 1 - HOUSE_EDGE.plinko,
): { multipliers: number[]; probabilities: number[] } {
  const probabilities = getBinomial(rows)
  const { curve, spread } = PLINKO_SPREAD[risk]
  const rowSpread = spread ** (rows / 16)
  const half = rows / 2
  const weights = probabilities.map((_, slot) => rowSpread ** ((Math.abs(slot - half) / half) ** curve))
  const weightedSum = weights.reduce((sum, weight, slot) => sum + weight * (probabilities[slot] ?? 0), 0)
  const scale = clampRtp(rtp) / weightedSum
  const multipliers = weights.map((weight) => roundMultiplier(weight * scale))

  return { multipliers, probabilities }
}

/** Declared returns outside 80–99.9% are treated as input errors, not as a game. */
function clampRtp(rtp: number): number {
  return Math.min(0.999, Math.max(0.8, rtp))
}

function createCrash(cashout: number, rtp = 1 - HOUSE_EDGE.crash): GameModel {
  const target = Math.max(1.01, cashout)
  const winChance = getCashoutChance(target, clampRtp(rtp))

  return {
    maxMultiplier: target,
    play: (rng) => (rng() < winChance ? target : 0),
    rtp: winChance * target,
    winChance,
  }
}

function createDice(chancePercent: number, rtp = 1 - HOUSE_EDGE.dice): GameModel {
  const chance = Math.min(95, Math.max(1, chancePercent)) / 100
  const payout = Math.floor((clampRtp(rtp) / chance) * 10000) / 10000

  return {
    maxMultiplier: payout,
    play: (rng) => (rng() < chance ? payout : 0),
    rtp: chance * payout,
    winChance: chance,
  }
}

function createPlinko(rows: PlinkoRows, risk: PlinkoRisk, declaredRtp?: number): GameModel {
  const { multipliers, probabilities } = getPlinkoTable(rows, risk, declaredRtp)
  const cumulative: number[] = []
  let total = 0

  for (const probability of probabilities) {
    total += probability
    cumulative.push(total)
  }

  const rtp = multipliers.reduce((sum, multiplier, slot) => sum + multiplier * (probabilities[slot] ?? 0), 0)
  const winChance = multipliers.reduce(
    (sum, multiplier, slot) => (multiplier > 1 ? sum + (probabilities[slot] ?? 0) : sum),
    0,
  )

  return {
    maxMultiplier: Math.max(...multipliers),
    play(rng) {
      const roll = rng()
      const slot = cumulative.findIndex((edge) => roll < edge)
      return multipliers[slot === -1 ? multipliers.length - 1 : slot] ?? 0
    },
    rtp,
    winChance,
  }
}

function createRoulette(bet: RouletteBet): GameModel {
  const { numbers, payout } = ROULETTE_BETS[bet]
  const winChance = numbers / 37

  return {
    maxMultiplier: payout,
    play: (rng) => (rng() < winChance ? payout : 0),
    rtp: winChance * payout,
    winChance,
  }
}

function getBinomial(rows: number): number[] {
  const result: number[] = []
  let coefficient = 1

  for (let slot = 0; slot <= rows; slot++) {
    result.push(coefficient / 2 ** rows)
    coefficient = (coefficient * (rows - slot)) / (slot + 1)
  }

  return result
}

function roundMultiplier(value: number): number {
  if (value >= 100) {
    return Math.round(value)
  }
  if (value >= 10) {
    return Math.round(value * 10) / 10
  }
  return Math.round(value * 100) / 100
}
