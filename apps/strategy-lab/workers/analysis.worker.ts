// The staged analysis behind every analysis widget. Each stage streams real intermediate results: the first
// rounds of the run, the sessions of the page game batch by batch, the other versions of the mechanic raced
// batch by batch on the same plan and seed, then the other tactics. Stages last at least STAGE_MS
// (utils/analysis-pace.ts) so each can be watched; the pace never runs ahead of the numbers, and "skip" drops
// the waiting, not the work.
import type { StrategyId } from '../data/site'

import { STAGE_MS } from '../utils/analysis-pace'
import { type RtpTarget, type TacticResult, toTacticResult, type VersionResult } from '../utils/sim/compare'
import { type DrawnRound, drawRounds } from '../utils/sim/rounds'
import { createSimulation, type Simulation, type SimulationConfig, type SimulationSummary } from '../utils/sim/run'
import { getGoalShare } from '../utils/sim/stats'

export type AnalysisCommand = { request: AnalysisRequest; type: 'run' } | { type: 'skip' }

export type AnalysisMessage =
  | { primary: SimulationSummary; tactics: TacticResult[]; type: 'done'; versions: VersionResult[] }
  | { rounds: AnalysisRound[]; type: 'rounds' }
  | { stage: AnalysisStage; type: 'stage' }
  | { summary: SimulationSummary; type: 'sessions' }
  | { tactics: LiveTactic[]; type: 'tactics' }
  | { type: 'versions'; versions: LiveVersion[] }

export interface AnalysisRequest {
  /** The plan in the page game (its RTP is in the target). */
  config: SimulationConfig<RtpTarget>
  primaryId: string
  /** Rounds shown in the ticker. */
  rounds: number
  tactics: StrategyId[]
  versions: { id: string; rtp: number }[]
}

/** One round with its uniform draw (0..1, the game's own randomness) and payout. */
export type AnalysisRound = DrawnRound

export type AnalysisStage = 'model' | 'report' | 'rounds' | 'sessions' | 'tactics' | 'versions'

export interface LiveTactic {
  done: number
  goalShare: number
  strategy: StrategyId
}

export interface LiveVersion {
  done: number
  goalShare: number
  id: string
}

const BATCH = 250

let skipped = false

const sleep = (ms: number): Promise<void> =>
  skipped || ms <= 0 ? Promise.resolve() : new Promise((resolve) => setTimeout(resolve, ms))

const post = (message: AnalysisMessage): void => self.postMessage(message)

self.onmessage = async (event: MessageEvent<AnalysisCommand>) => {
  if (event.data.type === 'skip') {
    skipped = true
    return
  }
  skipped = false
  await run(event.data.request)
}

/** Runs several simulations batch by batch in turn, so their live shares move together. */
async function race(
  simulations: Simulation[],
  sessions: number,
  report: (summaries: SimulationSummary[]) => void,
  pace: (progress: number) => Promise<void>,
): Promise<void> {
  if (simulations.length === 0) {
    await pace(1)
    return
  }
  while (simulations.some((simulation) => !simulation.isDone())) {
    for (const simulation of simulations) {
      simulation.runBatch(BATCH)
    }
    const summaries = simulations.map((simulation) => simulation.getSummary())
    report(summaries)
    const done = summaries.reduce((sum, summary) => sum + summary.sessionsDone, 0)
    await pace(done / (sessions * simulations.length))
  }
}

async function run(request: AnalysisRequest): Promise<void> {
  const { config } = request
  const hasTarget = config.takeProfit !== null

  await stage('model')

  await stage('rounds', async (pace) => {
    post({ rounds: drawRounds(config.target, config.seed, request.rounds), type: 'rounds' })
    await pace(1)
  })

  const primary = createSimulation(config)
  await stage('sessions', async (pace) => {
    while (!primary.isDone()) {
      primary.runBatch(BATCH)
      const summary = primary.getSummary()
      post({ summary, type: 'sessions' })
      await pace(summary.sessionsDone / config.sessions)
    }
  })
  const primarySummary = primary.getSummary()

  const versions = request.versions.map((version) => ({
    id: version.id,
    rtp: version.rtp,
    simulation: createSimulation({ ...config, target: { ...config.target, rtp: version.rtp } }),
  }))
  await stage('versions', async (pace) => {
    await race(
      versions.map((item) => item.simulation),
      config.sessions,
      (summaries) =>
        post({
          type: 'versions',
          versions: summaries.map((summary, index) => ({
            done: summary.sessionsDone,
            goalShare: getGoalShare(summary, hasTarget),
            id: versions[index]?.id ?? '',
          })),
        }),
      pace,
    )
  })

  const tactics = request.tactics.map((strategy) => ({
    simulation: createSimulation({ ...config, strategy }),
    strategy,
  }))
  await stage('tactics', async (pace) => {
    await race(
      tactics.map((item) => item.simulation),
      config.sessions,
      (summaries) =>
        post({
          tactics: summaries.map((summary, index) => ({
            done: summary.sessionsDone,
            goalShare: getGoalShare(summary, hasTarget),
            strategy: tactics[index]?.strategy ?? 'flat',
          })),
          type: 'tactics',
        }),
      pace,
    )
  })

  await stage('report')

  const versionResults: VersionResult[] = [
    toVersionResult(request.primaryId, config.target.rtp ?? 0.99, primarySummary, hasTarget),
    ...versions.map((item) => toVersionResult(item.id, item.rtp, item.simulation.getSummary(), hasTarget)),
  ].sort((left, right) => right.goalShare - left.goalShare || right.rtp - left.rtp)

  const tacticResults = [
    toTacticResult(config.strategy, primarySummary, hasTarget),
    ...tactics.map((item) => toTacticResult(item.strategy, item.simulation.getSummary(), hasTarget)),
  ].sort((left, right) => right.goalShare - left.goalShare || right.expectedProfit - left.expectedProfit)

  post({ primary: primarySummary, tactics: tacticResults, type: 'done', versions: versionResults })
}

async function stage(
  name: AnalysisStage,
  work?: (pace: (progress: number) => Promise<void>) => Promise<void>,
): Promise<void> {
  post({ stage: name, type: 'stage' })
  const start = Date.now()
  const duration = STAGE_MS[name]
  await work?.((progress) => sleep(progress * duration - (Date.now() - start)))
  await sleep(duration - (Date.now() - start))
}

function toVersionResult(id: string, rtp: number, summary: SimulationSummary, hasTarget: boolean): VersionResult {
  return {
    expectedProfit: summary.expectedProfit,
    goalShare: getGoalShare(summary, hasTarget),
    id,
    medianProfit: summary.final.median - summary.bankroll,
    profitableShare: summary.profitableShare,
    returnedPer100: rtp * 100,
    rtp,
  }
}
