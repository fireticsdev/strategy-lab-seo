// The lab's "day": one seed and one set of conditions per UTC date, the same for every visitor. Daily blocks
// (leader of the day, the tactic rating) run real simulations on them, so their picks change every day while
// every number stays reproducible: the same date always gives the same result.
import { type GameId, GAMES } from '../data/site'
import { createRng } from './sim/rng'

export interface DailyConditions {
  game: GameId
  maxRounds: number
  seed: number
  takeProfit: number
}

const DAY_MS = 86_400_000
const GOALS = [25, 50, 100]
const ROUNDS = [100, 200]

/** Today's game and limits, drawn from the date seed. */
export function getDailyConditions(date: Date): DailyConditions {
  const seed = getDailySeed(date)
  const random = createRng(seed)
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)] as T
  return { game: pick(GAMES), maxRounds: pick(ROUNDS), seed, takeProfit: pick(GOALS) }
}

/** 2026-12-09 → 20261209, by the UTC date. */
export function getDailySeed(date: Date): number {
  return date.getUTCFullYear() * 10_000 + (date.getUTCMonth() + 1) * 100 + date.getUTCDate()
}

/** Milliseconds until the next UTC midnight, when the daily blocks change. */
export function getMsToNextDay(now: Date): number {
  return DAY_MS - (now.getTime() % DAY_MS)
}

export function getPreviousDay(date: Date): Date {
  return new Date(date.getTime() - DAY_MS)
}
