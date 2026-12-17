// The answers printed into /picker and /analysis: the tools' own steps with their default form, so the HTML and the
// result a visitor gets by pressing the button agree.
import { describe, expect, it } from 'vitest'

import { ALL_TACTICS, getDefaultPlan, getLabConfig, getPrimary, LAB_SEED, LAB_SESSIONS } from '../data/lab'
import { getDefaultGame } from '../data/popular'
import {
  getPickerChecks,
  getPickerCounterpart,
  getPickerFinals,
  getPickerSearch,
  getPickerTop,
  PICKER_TOP,
  toPickerCell,
} from '../utils/picker'
import { createSimulation, runSimulation } from '../utils/sim/run'
import { runSearchItem } from '../utils/sim/search'
import { runAnalysisAnswer, runPickerAnswer, TOOL_ANSWER_TACTIC } from '../utils/tool-answers'

const game = getDefaultGame()

describe('tool answers', () => {
  it('analyses the plan the analysis widget starts with, every system ranked', () => {
    const answer = runAnalysisAnswer(game)
    const plan = getDefaultPlan(game, TOOL_ANSWER_TACTIC)

    expect(answer.plan).toEqual(plan)
    expect(plan.seed).toBe(LAB_SEED)
    expect(plan.sessions).toBe(LAB_SESSIONS)
    expect(answer.tactics.map((item) => item.strategy).sort()).toEqual([...ALL_TACTICS].sort())
    const shares = answer.tactics.map((item) => item.goalShare)
    expect(shares).toEqual(shares.toSorted((left, right) => right - left))
    expect(Object.values(answer.ends).reduce((sum, value) => sum + value, 0)).toBe(plan.sessions)
  })

  it('gives the numbers the worker reports batch by batch', () => {
    const plan = getDefaultPlan(game, TOOL_ANSWER_TACTIC)
    const config = getLabConfig(game, plan, getPrimary(game).rtp)
    const batched = createSimulation(config)
    while (!batched.isDone()) {
      batched.runBatch(250)
    }
    expect(batched.getSummary().ends).toEqual(runSimulation(config).ends)
    expect(runAnalysisAnswer(game).ends).toEqual(runSimulation(config).ends)
  })

  it('picks the three the picker shows, checked in the game and its counterpart', () => {
    const form = { budget: 100, goal: 'half' as const }
    const top = getPickerTop(getPickerSearch(game, form).map((item) => toPickerCell(runSearchItem(item))))
    const finals = getPickerFinals(
      game,
      top,
      getPickerChecks(game, form, top).map((item) => runSearchItem(item)),
    )
    const answer = runPickerAnswer(game)

    expect(answer.finals).toEqual(finals)
    expect(answer.finals).toHaveLength(PICKER_TOP)
    expect(getPickerSearch(game, form)).toHaveLength(ALL_TACTICS.length * game.targets.length)
    const shares = answer.finals.map((item) => item.goalShare)
    expect(shares).toEqual(shares.toSorted((left, right) => right - left))
    for (const item of answer.finals) {
      expect(item.bustShare).toBeGreaterThanOrEqual(0)
      expect(item.goalShare + item.bustShare).toBeLessThanOrEqual(1)
      expect(item.goalShare).toBeGreaterThan(0)
      expect(item.goalShare).toBeLessThan(1)
      expect(item.ownShare === undefined).toBe(!getPickerCounterpart(game))
    }
  })
})
