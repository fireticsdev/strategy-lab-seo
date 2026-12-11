// Runs a data study (data/research.ts): every betting system on every game with the same bankroll, bet, goal,
// round limit and seed, and the figures the study page, its chart and its data files print.
import type { StudyGame, StudySettings } from '../../data/research'
import type { StrategyId } from '../../data/site'

import { runSimulation } from './run'
import { getWilsonInterval } from './stats'

export interface StudyGameResult {
  id: StudyGame['id']
  /** One row per system, the most frequent goal first. */
  rows: StudyRow[]
  rtp: number
}

export interface StudyResult {
  games: StudyGameResult[]
  settings: StudySettings
}

export interface StudyRow {
  /** Share of sessions that lost the bankroll (could not cover the base bet). */
  bust: number
  /** Theoretical mean result: −(1 − RTP) × mean amount wagered. */
  expectedProfit: number
  /** Share of sessions that reached the goal, with its 95% Wilson interval. */
  goal: number
  goalHigh: number
  goalLow: number
  /** Simulated loss per 100 wagered: −mean result ÷ mean wagered × 100. Close to the house edge for every system. */
  lossPer100: number
  /** Largest single bet any session placed. */
  maxBet: number
  /** Simulated mean result of a session. */
  meanProfit: number
  meanRounds: number
  meanWagered: number
  /** Median balance at the end of a session. */
  medianFinal: number
  /** Share of sessions still short of the goal when the round limit came. */
  out: number
  strategy: StrategyId
}

export function runStudy(settings: StudySettings): StudyResult {
  return {
    games: settings.games.map((game) => {
      let rtp = 0
      const rows = settings.strategies.map((strategy) => {
        const summary = runSimulation({
          bankroll: settings.bankroll,
          baseBet: settings.baseBet,
          maxBet: game.maxBet,
          maxRounds: settings.maxRounds,
          seed: settings.seed,
          sessions: settings.sessions,
          stopLoss: null,
          strategy,
          takeProfit: settings.goal,
          target: game.target,
        })
        rtp = summary.rtp
        const done = Math.max(1, summary.sessionsDone)
        const interval = getWilsonInterval(summary.ends.takeProfit, done)

        return {
          bust: summary.ends.bust / done,
          expectedProfit: summary.expectedProfit,
          goal: summary.ends.takeProfit / done,
          goalHigh: interval.high,
          goalLow: interval.low,
          lossPer100: summary.meanWagered > 0 ? (-summary.meanProfit / summary.meanWagered) * 100 : 0,
          maxBet: summary.maxBetSeen,
          meanProfit: summary.meanProfit,
          meanRounds: summary.meanRounds,
          meanWagered: summary.meanWagered,
          medianFinal: summary.final.median,
          out: summary.ends.maxRounds / done,
          strategy,
        }
      })

      return {
        id: game.id,
        rows: rows.sort((left, right) => right.goal - left.goal || right.meanProfit - left.meanProfit),
        rtp,
      }
    }),
    settings,
  }
}
