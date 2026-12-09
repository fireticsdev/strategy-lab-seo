// Runs many independent sessions of one strategy and summarises them.
// Used on the server (SSG numbers in HTML) and inside the browser worker (live runs).
import type { StrategyId } from '../../data/site'

import { createGameModel, type GameModel, type GameTarget, type SimTarget } from './games'
import { createRng, type Rng } from './rng'
import { createBettor, type RoundOutcome } from './strategies'

/** Balance percentiles across sessions after a number of rounds. Finished sessions keep their final balance. */
export interface BandPoint {
  /** Share of sessions already bust at this round. */
  bust: number
  /** Bankroll minus the house edge × mean amount wagered so far: where the average session should be. */
  expected: number
  p10: number
  p25: number
  p50: number
  p75: number
  p90: number
  round: number
}

export interface HistogramBin {
  count: number
  from: number
  to: number
}

export type SessionEnd = 'bust' | 'maxRounds' | 'stopLoss' | 'takeProfit'

export interface Simulation {
  countFinalBalances: (boundaries: readonly number[]) => number[]
  /** Sessions finished so far and how they ended: cheap, for live progress. */
  getProgress: () => { done: number; ends: Record<SessionEnd, number>; meanFinal: number }
  getSummary: () => SimulationSummary
  isDone: () => boolean
  runBatch: (count: number) => void
}

export interface SimulationConfig<Target extends SimTarget = GameTarget> {
  bankroll: number
  baseBet: number
  /** Table limit; null = no limit. */
  maxBet: null | number
  maxRounds: number
  seed: number
  sessions: number
  /** Stop when the session is down by this amount; null = off. */
  stopLoss: null | number
  strategy: StrategyId
  /** Stop when the session is up by this amount; null = off. */
  takeProfit: null | number
  target: Target
}

export interface SimulationSummary {
  bands: BandPoint[]
  bankroll: number
  ends: Record<SessionEnd, number>
  /** Theoretical result: −(1 − RTP) × mean amount wagered. */
  expectedProfit: number
  final: {
    max: number
    mean: number
    median: number
    min: number
    p05: number
    p25: number
    p75: number
    p95: number
  }
  histogram: HistogramBin[]
  maxBetSeen: number
  meanProfit: number
  meanRounds: number
  meanWagered: number
  paths: number[][]
  profitableShare: number
  rtp: number
  sessions: number
  sessionsDone: number
}

/** Sessions sampled for the percentile bands, and points along the round axis. */
const BAND_SESSIONS = 2000
const BAND_POINTS = 60
const HISTOGRAM_BINS = 24
const PATH_COUNT = 16
const PATH_POINTS = 120

export interface SessionResult {
  balance: number
  end: SessionEnd
  rounds: number
  wagered: number
}

export interface SessionRound {
  balance: number
  bet: number
  outcome: RoundOutcome
  profit: number
  round: number
  /** Amount wagered in the session so far. */
  wagered: number
}

export function createSimulation(config: SimulationConfig<SimTarget>): Simulation {
  const rng = createRng(config.seed)
  const model = createGameModel(config.target)
  const finals = new Float64Array(config.sessions)
  const ends: Record<SessionEnd, number> = { bust: 0, maxRounds: 0, stopLoss: 0, takeProfit: 0 }
  const paths: number[][] = []
  const pathStride = Math.max(1, Math.ceil(config.maxRounds / PATH_POINTS))

  const bandStride = Math.max(1, Math.ceil(config.maxRounds / BAND_POINTS))
  const bandSize = Math.floor(config.maxRounds / bandStride) + 1
  const bandSessions = Math.min(BAND_SESSIONS, config.sessions)
  const bandBalance = new Float32Array(bandSessions * bandSize)
  const bandWagered = new Float32Array(bandSessions * bandSize)

  let done = 0
  let totalRounds = 0
  let totalWagered = 0
  let maxBetSeen = 0
  let finalSum = 0

  function runSession(recordPath: boolean): void {
    const path: number[] = recordPath ? [config.bankroll] : []
    const bandOffset = done < bandSessions ? done * bandSize : -1

    if (bandOffset >= 0) {
      bandBalance[bandOffset] = config.bankroll
    }

    const session = playSession(config, model, rng, (round) => {
      totalWagered += round.bet
      maxBetSeen = Math.max(maxBetSeen, round.bet)

      if (bandOffset >= 0 && round.round % bandStride === 0) {
        bandBalance[bandOffset + round.round / bandStride] = round.balance
        bandWagered[bandOffset + round.round / bandStride] = round.wagered
      }

      if (recordPath && round.round % pathStride === 0) {
        path.push(round.balance)
      }
    })
    const { balance, end, rounds, wagered } = session

    if (bandOffset >= 0) {
      for (let point = Math.floor(rounds / bandStride) + 1; point < bandSize; point++) {
        bandBalance[bandOffset + point] = balance
        bandWagered[bandOffset + point] = wagered
      }
    }

    if (recordPath) {
      if (path[path.length - 1] !== balance) {
        path.push(balance)
      }
      paths.push(path)
    }

    ends[end] += 1
    totalRounds += rounds
    finals[done] = balance
    finalSum += balance
    done += 1
  }

  return {
    countFinalBalances(boundaries) {
      const counts = Array<number>(boundaries.length + 1).fill(0)
      for (const balance of finals.subarray(0, done)) {
        const index = boundaries.findIndex((end) => balance < end)
        const bucket = index < 0 ? boundaries.length : index
        counts[bucket] = (counts[bucket] ?? 0) + 1
      }
      return counts
    },
    getProgress: () => ({ done, ends: { ...ends }, meanFinal: done ? finalSum / done : config.bankroll }),
    getSummary: () =>
      summarize({
        bands: getBands({
          balance: bandBalance,
          bankroll: config.bankroll,
          baseBet: config.baseBet,
          edge: 1 - model.rtp,
          sessions: Math.min(done, bandSessions),
          size: bandSize,
          stride: bandStride,
          wagered: bandWagered,
        }),
        config,
        done,
        ends,
        finals: finals.subarray(0, done),
        maxBetSeen,
        paths,
        rtp: model.rtp,
        totalRounds,
        totalWagered,
      }),
    isDone: () => done >= config.sessions,
    runBatch(count) {
      const last = Math.min(config.sessions, done + count)
      while (done < last) {
        runSession(done < PATH_COUNT)
      }
    },
  }
}

/**
 * One session, round by round. The bulk run and the live replay both use it, so what the visitor watches is
 * the same session the statistics count.
 */
export function playSession(
  config: SimulationConfig<SimTarget>,
  model: GameModel,
  rng: Rng,
  onRound?: (round: SessionRound) => void,
): SessionResult {
  const bettor = createBettor(config.strategy, config.baseBet)
  let balance = config.bankroll
  let rounds = 0
  let wagered = 0

  while (true) {
    if (config.takeProfit !== null && balance >= config.bankroll + config.takeProfit) {
      return { balance, end: 'takeProfit', rounds, wagered }
    }
    if (config.stopLoss !== null && balance <= config.bankroll - config.stopLoss) {
      return { balance, end: 'stopLoss', rounds, wagered }
    }
    if (balance < config.baseBet) {
      return { balance, end: 'bust', rounds, wagered }
    }
    if (rounds >= config.maxRounds) {
      return { balance, end: 'maxRounds', rounds, wagered }
    }

    const wanted = bettor.nextBet()
    const bet = toCents(Math.min(wanted, config.maxBet ?? Infinity, balance))
    const payout = model.play(rng)
    const profit = toCents(bet * payout - bet)
    const outcome = getOutcome(profit)

    balance = toCents(balance + profit)
    rounds += 1
    wagered += bet
    bettor.settle(outcome, profit)
    onRound?.({ balance, bet, outcome, profit, round: rounds, wagered })
  }
}

/** The first `count` sessions of a run with this config, every round recorded. Same seed, same sessions. */
export function replaySessions(
  config: SimulationConfig<SimTarget>,
  count: number,
): { result: SessionResult; rounds: SessionRound[] }[] {
  const rng = createRng(config.seed)
  const model = createGameModel(config.target)
  return Array.from({ length: count }, () => {
    const rounds: SessionRound[] = []
    const result = playSession(config, model, rng, (round) => rounds.push(round))
    return { result, rounds }
  })
}

export function runSimulation(config: SimulationConfig<SimTarget>): SimulationSummary {
  const simulation = createSimulation(config)
  simulation.runBatch(config.sessions)
  return simulation.getSummary()
}

function getBands(input: {
  balance: Float32Array
  bankroll: number
  baseBet: number
  edge: number
  sessions: number
  size: number
  stride: number
  wagered: Float32Array
}): BandPoint[] {
  const column = new Float64Array(input.sessions)
  const bands: BandPoint[] = []

  for (let point = 0; point < input.size; point++) {
    let bust = 0
    let wageredSum = 0
    for (let session = 0; session < input.sessions; session++) {
      const value = input.balance[session * input.size + point] ?? 0
      column[session] = value
      wageredSum += input.wagered[session * input.size + point] ?? 0
      if (value < input.baseBet) {
        bust += 1
      }
    }
    column.sort()
    const count = Math.max(1, input.sessions)

    bands.push({
      bust: bust / count,
      expected: toCents(input.bankroll - input.edge * (wageredSum / count)),
      p10: getQuantile(column, 0.1),
      p25: getQuantile(column, 0.25),
      p50: getQuantile(column, 0.5),
      p75: getQuantile(column, 0.75),
      p90: getQuantile(column, 0.9),
      round: point * input.stride,
    })
  }

  return bands
}

function getHistogram(sorted: Float64Array, bankroll: number): HistogramBin[] {
  const top = Math.max(bankroll * 2, getQuantile(sorted, 0.99))
  const width = top / HISTOGRAM_BINS || 1
  const bins: HistogramBin[] = Array.from({ length: HISTOGRAM_BINS }, (_, index) => ({
    count: 0,
    from: toCents(index * width),
    to: toCents((index + 1) * width),
  }))

  for (const value of sorted) {
    const index = Math.min(HISTOGRAM_BINS - 1, Math.floor(value / width))
    const bin = bins[index]
    if (bin) {
      bin.count += 1
    }
  }

  return bins
}

function getOutcome(profit: number): RoundOutcome {
  if (profit > 0) {
    return 'win'
  }
  return profit < 0 ? 'loss' : 'push'
}

function getQuantile(sorted: Float64Array, quantile: number): number {
  if (sorted.length === 0) {
    return 0
  }
  const index = Math.min(sorted.length - 1, Math.max(0, Math.round(quantile * (sorted.length - 1))))
  return sorted[index] ?? 0
}

function summarize(input: {
  bands: BandPoint[]
  config: SimulationConfig<SimTarget>
  done: number
  ends: Record<SessionEnd, number>
  finals: Float64Array
  maxBetSeen: number
  paths: number[][]
  rtp: number
  totalRounds: number
  totalWagered: number
}): SimulationSummary {
  const { config, done, finals } = input
  const sorted = Float64Array.from(finals).sort()
  const count = Math.max(1, done)
  let sum = 0
  let profitable = 0

  for (const value of sorted) {
    sum += value
    if (value > config.bankroll) {
      profitable += 1
    }
  }

  const meanWagered = input.totalWagered / count

  return {
    bands: input.bands,
    bankroll: config.bankroll,
    ends: { ...input.ends },
    expectedProfit: toCents(-(1 - input.rtp) * meanWagered),
    final: {
      max: sorted[sorted.length - 1] ?? 0,
      mean: toCents(sum / count),
      median: getQuantile(sorted, 0.5),
      min: sorted[0] ?? 0,
      p05: getQuantile(sorted, 0.05),
      p25: getQuantile(sorted, 0.25),
      p75: getQuantile(sorted, 0.75),
      p95: getQuantile(sorted, 0.95),
    },
    histogram: getHistogram(sorted, config.bankroll),
    maxBetSeen: input.maxBetSeen,
    meanProfit: toCents(sum / count - config.bankroll),
    meanRounds: Math.round((input.totalRounds / count) * 10) / 10,
    meanWagered: toCents(meanWagered),
    paths: input.paths.map((path) => [...path]),
    profitableShare: profitable / count,
    rtp: input.rtp,
    sessions: config.sessions,
    sessionsDone: done,
  }
}

function toCents(value: number): number {
  return Math.round(value * 100) / 100
}
