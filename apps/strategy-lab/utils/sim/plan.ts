// A forecast plan: a bet of the game for every round, in a fixed mix of risk tiers (safe, medium, long shot), played
// with one betting system. The mix is fixed so a forecast always carries risky rounds; the search picks which bet
// of a tier goes to each round and the order of the tiers. It starts from the safest bet of every tier spread over
// the rounds, then tries every bet of the same tier in each round and every swap of two rounds of different tiers
// on the same simulated sessions (common random numbers), keeping a change only when the chance to finish in
// profit grows. The chances it reports come from fresh sessions of another seed.
import type { StrategyId } from '../../data/site'

import { createGameModel, type GameModel, type SimTarget } from './games'
import { createRng, type Rng } from './rng'
import { createBettor, type RoundOutcome } from './strategies'

export interface PlanBet {
  target: SimTarget
  tier: PlanTier
}

export interface PlanInput {
  bankroll: number
  bets: PlanBet[]
  seed: number
  /** Sessions per comparison while searching. */
  sessions: number
  strategy: StrategyId
  /** Rounds of each tier; their sum is the number of rounds. */
  tiers: Record<PlanTier, number>
}

export interface PlanResult {
  /** Index into `bets` for every round. */
  picks: number[]
  /** Chance to finish in profit playing every round. */
  share: number
  /** Same, sitting out the long-shot rounds. */
  shareWithoutBad: number
}

export type PlanTier = 'bad' | 'fair' | 'good'

const PASSES = 2
/** A change must add at least this much to the chance on the search sessions. */
const MIN_GAIN = 0.001
export const PLAN_CHECK_SESSIONS = 20_000
const CHECK_SEED_SHIFT = 7919
const EPSILON = 1e-9
const TIER_ORDER: PlanTier[] = ['good', 'fair', 'bad']

export function buildPlan(input: PlanInput): PlanResult {
  const models = input.bets.map((bet) => createGameModel(bet.target))
  let picks = getStartPicks(input, models)
  let best = getPlanShare(picks, input, models, input.sessions, input.seed)

  const tryPicks = (candidate: number[]): void => {
    const share = getPlanShare(candidate, input, models, input.sessions, input.seed)
    if (share > best + MIN_GAIN) {
      best = share
      picks = candidate
    }
  }

  for (let pass = 0; pass < PASSES; pass += 1) {
    for (let round = 0; round < picks.length; round += 1) {
      const tier = input.bets[picks[round] ?? 0]?.tier
      for (const [index, bet] of input.bets.entries()) {
        if (bet.tier === tier && index !== picks[round]) {
          tryPicks(picks.map((pick, position) => (position === round ? index : pick)))
        }
      }
    }
    for (let left = 0; left < picks.length; left += 1) {
      for (let right = left + 1; right < picks.length; right += 1) {
        const leftPick = picks[left] ?? 0
        const rightPick = picks[right] ?? 0
        if (input.bets[leftPick]?.tier !== input.bets[rightPick]?.tier) {
          tryPicks(picks.map((pick, position) => swapAt(pick, position, left, right, leftPick, rightPick)))
        }
      }
    }
  }

  const checkSeed = input.seed + CHECK_SEED_SHIFT
  return {
    picks,
    share: getPlanShare(picks, input, models, PLAN_CHECK_SESSIONS, checkSeed),
    shareWithoutBad: getPlanShare(picks, input, models, PLAN_CHECK_SESSIONS, checkSeed, true),
  }
}

/** Chance that a session of the plan ends above the bankroll; `skipBad` sits out the long-shot rounds. */
export function getPlanShare(
  picks: number[],
  input: Pick<PlanInput, 'bankroll' | 'bets' | 'strategy'>,
  models: GameModel[],
  sessions: number,
  seed: number,
  skipBad = false,
): number {
  const rng = createRng(seed)
  let ahead = 0
  for (let session = 0; session < sessions; session += 1) {
    ahead += playPlan(picks, input, models, rng, skipBad) > input.bankroll + EPSILON ? 1 : 0
  }
  return sessions ? ahead / sessions : 0
}

function getOutcome(profit: number): RoundOutcome {
  if (profit > EPSILON) {
    return 'win'
  }
  return profit < -EPSILON ? 'loss' : 'push'
}

/** The safest bet of each tier (highest win chance), the tiers spread evenly over the rounds. */
function getStartPicks(input: PlanInput, models: GameModel[]): number[] {
  const slots = TIER_ORDER.flatMap((tier) => {
    const count = input.tiers[tier]
    const safest = input.bets
      .map((bet, index) => ({ chance: models[index]?.winChance ?? 0, index, tier: bet.tier }))
      .filter((bet) => bet.tier === tier)
      .toSorted((left, right) => right.chance - left.chance)[0]
    return Array.from({ length: safest ? count : 0 }, (_, index) => ({
      pick: safest?.index ?? 0,
      position: (index + 0.5) / count,
    }))
  })
  return slots.toSorted((left, right) => left.position - right.position).map((slot) => slot.pick)
}

/** Final balance of one session. A long-shot round that is sat out places no bet and leaves the strategy as is. */
function playPlan(
  picks: number[],
  input: Pick<PlanInput, 'bankroll' | 'bets' | 'strategy'>,
  models: GameModel[],
  rng: Rng,
  skipBad: boolean,
): number {
  const bettor = createBettor(input.strategy, 1)
  let balance = input.bankroll
  for (const pick of picks) {
    if (skipBad && input.bets[pick]?.tier === 'bad') {
      continue
    }
    const stake = Math.min(bettor.nextBet(), balance)
    const payout = models[pick]?.play(rng) ?? 0
    const profit = stake * (payout - 1)
    balance += profit
    bettor.settle(getOutcome(profit), profit)
  }
  return balance
}

function swapAt(
  pick: number,
  position: number,
  left: number,
  right: number,
  leftPick: number,
  rightPick: number,
): number {
  if (position === left) {
    return rightPick
  }
  return position === right ? leftPick : pick
}
