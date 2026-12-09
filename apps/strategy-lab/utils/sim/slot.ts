// Generic slot model for calculators: a paytable shape per volatility, scaled to the chosen RTP.
// It is a model, not any specific game; the UI must say so.
import { createRng, type Rng } from './rng'

export interface SlotModel {
  hitRate: number
  maxMultiplier: number
  play: (rng: Rng) => number
  rtp: number
  /** Probability that a spin returns more than the bet. */
  winChance: number
}

export type Volatility = 'high' | 'low' | 'medium'

/** [multiplier, relative weight] before scaling. */
const SLOT_SHAPES: Record<Volatility, [number, number][]> = {
  high: [
    [0.5, 0.05],
    [1, 0.05],
    [2, 0.04],
    [5, 0.02],
    [20, 0.006],
    [100, 0.0012],
    [500, 0.0002],
    [5000, 0.00001],
  ],
  low: [
    [0.5, 0.12],
    [1, 0.1],
    [2, 0.08],
    [3, 0.04],
    [5, 0.02],
    [10, 0.008],
    [25, 0.002],
    [50, 0.0005],
  ],
  medium: [
    [0.5, 0.08],
    [1, 0.07],
    [2, 0.06],
    [5, 0.03],
    [10, 0.012],
    [25, 0.004],
    [100, 0.0008],
    [500, 0.00008],
  ],
}

export interface WageringResult {
  completedShare: number
  expectedLoss: number
  /** Mean balance left when wagering was completed (0 for busted sessions). */
  meanCashout: number
  turnover: number
}

export function createSlotModel(rtp: number, volatility: Volatility): SlotModel {
  const shape = SLOT_SHAPES[volatility]
  const baseReturn = shape.reduce((sum, [multiplier, weight]) => sum + multiplier * weight, 0)
  const scale = rtp / baseReturn
  const outcomes = shape.map(([multiplier, weight]) => ({ multiplier, probability: weight * scale }))
  const hitRate = outcomes.reduce((sum, outcome) => sum + outcome.probability, 0)
  const winChance = outcomes
    .filter((outcome) => outcome.multiplier > 1)
    .reduce((sum, outcome) => sum + outcome.probability, 0)

  return {
    hitRate,
    maxMultiplier: Math.max(...outcomes.map((outcome) => outcome.multiplier)),
    play(rng) {
      let roll = rng()
      for (const outcome of outcomes) {
        if (roll < outcome.probability) {
          return outcome.multiplier
        }
        roll -= outcome.probability
      }
      return 0
    },
    rtp,
    winChance,
  }
}

/** Plays until the wagering turnover is reached or the balance drops below one bet. */
export function simulateWagering(input: {
  bet: number
  rtp: number
  seed: number
  sessions: number
  startBalance: number
  turnover: number
  volatility: Volatility
}): WageringResult {
  const rng = createRng(input.seed)
  const model = createSlotModel(input.rtp, input.volatility)
  let completed = 0
  let cashoutSum = 0

  for (let session = 0; session < input.sessions; session++) {
    let balance = input.startBalance
    let wagered = 0

    while (wagered < input.turnover && balance >= input.bet) {
      balance += input.bet * model.play(rng) - input.bet
      wagered += input.bet
    }

    if (wagered >= input.turnover) {
      completed += 1
      cashoutSum += balance
    }
  }

  return {
    completedShare: completed / Math.max(1, input.sessions),
    expectedLoss: Math.round(input.turnover * (1 - input.rtp) * 100) / 100,
    meanCashout: Math.round((cashoutSum / Math.max(1, input.sessions)) * 100) / 100,
    turnover: input.turnover,
  }
}
