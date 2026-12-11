// The answers /picker and /analysis print into their HTML: the tool with its default form (the most played quick
// game, $100, goal +50%, the default seed) run on the server, so a search engine reads a real result and a visitor
// who presses the button gets the same numbers. Built by server/utils/tool-answers.ts at build time.
import type { StrategyId } from '../data/site'

import {
  ALL_TACTICS,
  getDefaultPlan,
  getLabConfig,
  getPrimary,
  LAB_UNITS,
  type LabGame,
  type LabGoal,
  type LabPlan,
} from '../data/lab'
import { type PickerFinal, runPicker } from './picker'
import { type TacticResult, toTacticResult } from './sim/compare'
import { runSimulation, type SessionEnd } from './sim/run'

export interface AnalysisAnswer {
  ends: Record<SessionEnd, number>
  /** Mean and median result of a session as a share of the budget (−0.12 = −12%). */
  meanResult: number
  medianResult: number
  plan: LabPlan
  rtp: number
  /** Every system on the same rounds, the most frequent goal first (the analysis report's ranking). */
  tactics: TacticResult[]
}

export interface PickerAnswer {
  budget: number
  finals: PickerFinal[]
  game: string
  goal: LabGoal
}

export interface ToolAnswers {
  analysis: AnalysisAnswer
  picker: PickerAnswer
}

export const TOOL_ANSWER_BUDGET = 100
export const TOOL_ANSWER_GOAL: LabGoal = 'half'
export const TOOL_ANSWER_TACTIC: StrategyId = 'martingale'

/** The analysis of the default plan, as the widget on /analysis runs it (every system ranked). */
export function runAnalysisAnswer(game: LabGame): AnalysisAnswer {
  const plan = getDefaultPlan(game, TOOL_ANSWER_TACTIC)
  const primary = getPrimary(game)
  const config = getLabConfig(game, plan, primary.rtp)
  const hasTarget = config.takeProfit !== null
  const summary = runSimulation(config)
  const tactics = [
    toTacticResult(plan.strategy, summary, hasTarget),
    ...ALL_TACTICS.filter((strategy) => strategy !== plan.strategy).map((strategy) =>
      toTacticResult(strategy, runSimulation({ ...config, strategy }), hasTarget),
    ),
  ].sort((left, right) => right.goalShare - left.goalShare || right.expectedProfit - left.expectedProfit)

  return {
    ends: summary.ends,
    meanResult: summary.meanProfit / LAB_UNITS,
    medianResult: (summary.final.median - summary.bankroll) / LAB_UNITS,
    plan,
    rtp: primary.rtp,
    tactics,
  }
}

export function runPickerAnswer(game: LabGame): PickerAnswer {
  return {
    budget: TOOL_ANSWER_BUDGET,
    finals: runPicker(game, { budget: TOOL_ANSWER_BUDGET, goal: TOOL_ANSWER_GOAL }),
    game: game.id,
    goal: TOOL_ANSWER_GOAL,
  }
}
