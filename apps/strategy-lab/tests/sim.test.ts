import { describe, expect, it } from 'vitest'

import {
  type CatalogGame,
  type CatalogRow,
  FEATURED_GAMES,
  getGameRtp,
  getPredictorGame,
  getPredictorPath,
  PREDICTOR_ORIGINALS,
  toPlayGame,
} from '../data/catalog'
import {
  getDefaultPlan,
  getLabConfig,
  getPrimary,
  getTargetChance,
  LAB_GAMES,
  MERGED_PREDICTOR_GAMES,
  PREDICTOR_GAMES,
} from '../data/lab'
import { getDefaultGame, getPopular } from '../data/popular'
import popular from '../data/popular.json'
import { getPredictorBets, getRouletteSpot, PLAN_TIERS } from '../data/predictor'
import { getDefaultConfig } from '../data/presets'
import { STRATEGIES, type StrategyId } from '../data/site'
import catalog from '../public/data/catalog.json'
import { getDailyConditions, getDailySeed, getMsToNextDay, getPreviousDay } from '../utils/daily'
import { toRoundAmount } from '../utils/format'
import { compareTactics, compareVersions, getEdgeRatio, getPlanCost } from '../utils/sim/compare'
import { createGameModel, type GameTarget, getCashoutChance, getPlinkoTable } from '../utils/sim/games'
import { buildPlan, getPlanShare } from '../utils/sim/plan'
import { createRng } from '../utils/sim/rng'
import { drawRounds } from '../utils/sim/rounds'
import { createSimulation, replaySessions, runSimulation, type SimulationConfig } from '../utils/sim/run'
import { createSlotModel } from '../utils/sim/slot'
import { getGoalShare, getWilsonInterval } from '../utils/sim/stats'
import {
  CASHOUT_TABLE_MULTIPLIERS,
  getCashoutTable,
  getMinesTable,
  MINES_TABLE_MINES,
  MINES_TABLE_TILES,
  type MinesCell,
} from '../utils/sim/tables'
import { getRoundView } from '../utils/view'

const ROUNDS = 1_000_000

function measureRtp(target: GameTarget, seed = 7): number {
  const model = createGameModel(target)
  const rng = createRng(seed)
  let paid = 0
  for (let round = 0; round < ROUNDS; round++) {
    paid += model.play(rng)
  }
  return paid / ROUNDS
}

describe('rng', () => {
  it('repeats the sequence for the same seed', () => {
    const first = createRng(42)
    const second = createRng(42)
    const values = Array.from({ length: 5 }, () => first())
    expect(Array.from({ length: 5 }, () => second())).toEqual(values)
  })

  it('stays in [0, 1) and is roughly uniform', () => {
    const rng = createRng(1)
    let sum = 0
    for (let index = 0; index < 200_000; index++) {
      const value = rng()
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
      sum += value
    }
    expect(sum / 200_000).toBeCloseTo(0.5, 2)
  })
})

describe('game models', () => {
  it('european roulette returns 36/37', () => {
    expect(createGameModel({ bet: 'red', game: 'roulette' }).rtp).toBeCloseTo(36 / 37, 10)
    expect(measureRtp({ bet: 'red', game: 'roulette' })).toBeCloseTo(36 / 37, 2)
    expect(measureRtp({ bet: 'dozen', game: 'roulette' })).toBeCloseTo(36 / 37, 2)
  })

  it('dice and crash keep a 1% edge', () => {
    expect(measureRtp({ chance: 49.5, game: 'dice' })).toBeCloseTo(0.99, 2)
    expect(measureRtp({ cashout: 2, game: 'crash' })).toBeCloseTo(0.99, 2)
    expect(createGameModel({ cashout: 10, game: 'crash' }).winChance).toBeCloseTo(0.099, 6)
  })

  it('crash honours a declared RTP (Aviator 97%) and the cash-out chance is rtp / multiplier', () => {
    expect(measureRtp({ cashout: 2, game: 'crash', rtp: 0.97 })).toBeCloseTo(0.97, 2)
    expect(createGameModel({ cashout: 1.5, game: 'crash', rtp: 0.97 }).winChance).toBeCloseTo(0.97 / 1.5, 10)
    expect(getCashoutChance(1.5, 0.97)).toBeCloseTo(0.6467, 4)
    expect(getCashoutChance(1, 0.97)).toBeCloseTo(0.97, 10)
    expect(getCashoutChance(0.5, 0.99)).toBeCloseTo(0.99, 10)
  })

  it('plinko tables have probabilities summing to 1 and RTP close to 99%', () => {
    for (const rows of [8, 12, 16] as const) {
      for (const risk of ['low', 'medium', 'high'] as const) {
        const { probabilities } = getPlinkoTable(rows, risk)
        expect(probabilities.reduce((sum, value) => sum + value, 0)).toBeCloseTo(1, 10)
        const model = createGameModel({ game: 'plinko', risk, rows })
        expect(model.rtp).toBeGreaterThan(0.97)
        expect(model.rtp).toBeLessThan(1)
      }
    }
  })

  it('slot model is scaled to the requested RTP', () => {
    for (const volatility of ['low', 'medium', 'high'] as const) {
      const model = createSlotModel(0.96, volatility)
      expect(model.hitRate).toBeLessThan(1)
      const rng = createRng(3)
      let paid = 0
      for (let spin = 0; spin < 2_000_000; spin++) {
        paid += model.play(rng)
      }
      expect(paid / 2_000_000).toBeCloseTo(0.96, volatility === 'high' ? 1 : 2)
    }
  })
})

describe('strategies', () => {
  const base = {
    bankroll: 100,
    baseBet: 1,
    maxBet: null,
    maxRounds: 200,
    seed: 11,
    sessions: 20_000,
    stopLoss: null,
    takeProfit: null,
    target: { bet: 'red', game: 'roulette' } as GameTarget,
  }

  it('is reproducible with the same seed', () => {
    const first = runSimulation({ ...base, sessions: 2000, strategy: 'martingale' })
    const second = runSimulation({ ...base, sessions: 2000, strategy: 'martingale' })
    expect(second).toEqual(first)
  })

  it.each(STRATEGIES)('%s cannot beat the house edge: mean profit ≈ −edge × wagered', (strategy: StrategyId) => {
    const summary = runSimulation({ ...base, strategy })
    const edgeLoss = -(1 / 37) * summary.meanWagered
    // Mean profit follows the theoretical loss within sampling noise.
    expect(Math.abs(summary.meanProfit - edgeLoss)).toBeLessThan(Math.max(1, summary.meanWagered * 0.01))
    expect(summary.meanProfit).toBeLessThan(0.5)
    const totalEnds = Object.values(summary.ends).reduce((sum, value) => sum + value, 0)
    expect(totalEnds).toBe(base.sessions)
  })

  it('martingale with a take-profit wins often but loses on average', () => {
    const summary = runSimulation({ ...base, strategy: 'martingale', takeProfit: 20 })
    expect(summary.ends.takeProfit / summary.sessions).toBeGreaterThan(0.6)
    expect(summary.meanProfit).toBeLessThan(0)
  })

  it('respects the table limit', () => {
    const summary = runSimulation({ ...base, maxBet: 16, strategy: 'martingale' })
    expect(summary.maxBetSeen).toBeLessThanOrEqual(16)
  })

  it('builds chart bands that start at the bankroll, stay ordered and match the session ends', () => {
    const summary = runSimulation({ ...base, sessions: 2000, strategy: 'flat' })
    const first = summary.bands[0]
    const last = summary.bands.at(-1)
    expect(first).toMatchObject({ bust: 0, expected: 100, p10: 100, p50: 100, p90: 100, round: 0 })
    expect(last?.round).toBe(base.maxRounds)

    for (const [index, band] of summary.bands.entries()) {
      expect(band.p10).toBeLessThanOrEqual(band.p25)
      expect(band.p25).toBeLessThanOrEqual(band.p50)
      expect(band.p50).toBeLessThanOrEqual(band.p75)
      expect(band.p75).toBeLessThanOrEqual(band.p90)
      const previous = summary.bands[index - 1]
      if (previous) {
        expect(band.bust).toBeGreaterThanOrEqual(previous.bust)
        expect(band.expected).toBeLessThanOrEqual(previous.expected)
      }
    }
    // The last point is where every session ended: its expected line is bankroll − edge × mean wagered.
    expect(last?.bust).toBeCloseTo(summary.ends.bust / summary.sessions, 2)
    expect(last?.expected).toBeCloseTo(100 - summary.meanWagered / 37, 0)
  })
})

describe('money rounding', () => {
  it('rounds converted amounts to two significant digits', () => {
    expect(toRoundAmount(7903.4)).toBe(7900)
    expect(toRoundAmount(1.37)).toBe(1.4)
    expect(toRoundAmount(100)).toBe(100)
    expect(toRoundAmount(0)).toBe(0)
  })
})

describe('session replay', () => {
  it('replays exactly the sessions the bulk run counts', () => {
    for (const strategy of ['martingale', 'paroli', 'flat'] as const) {
      const config: SimulationConfig = {
        bankroll: 100,
        baseBet: 1,
        maxBet: 500,
        maxRounds: 200,
        seed: 4242,
        sessions: 12,
        stopLoss: null,
        strategy,
        takeProfit: 50,
        target: { bet: 'red', game: 'roulette' },
      }
      const simulation = createSimulation(config)
      simulation.runBatch(config.sessions)
      const summary = simulation.getSummary()
      const replay = replaySessions(config, config.sessions)

      const finals = replay.map((session) => session.result.balance)
      expect(finals.reduce((sum, value) => sum + value, 0) / finals.length).toBeCloseTo(summary.final.mean, 2)
      expect(replay.filter((session) => session.result.end === 'bust').length).toBe(summary.ends.bust)
      for (const session of replay) {
        expect(session.rounds.length).toBe(session.result.rounds)
        expect(session.rounds.at(-1)?.balance ?? config.bankroll).toBe(session.result.balance)
      }
    }
  })
})

describe('tactics on any slot', () => {
  it('runs a tactic on the slot model and the average follows its RTP', () => {
    const summary = runSimulation({
      bankroll: 100,
      baseBet: 1,
      maxBet: null,
      maxRounds: 200,
      seed: 7,
      sessions: 4000,
      stopLoss: null,
      strategy: 'flat',
      takeProfit: null,
      target: { game: 'slot', rtp: 0.96, volatility: 'medium' },
    })
    expect(summary.rtp).toBeCloseTo(0.96, 6)
    // Flat bet: the mean loss tracks the expected loss (edge × amount wagered) within sampling noise.
    expect(Math.abs(summary.meanProfit - summary.expectedProfit)).toBeLessThan(4)
  })
})

describe('plan cost comparison', () => {
  it('costs the house edge times the amount wagered, whatever the tactic', () => {
    expect(getPlanCost(1000, 0.97)).toBeCloseTo(-30, 10)
    expect(getPlanCost(1000, 0.99)).toBeCloseTo(-10, 10)
    expect(getPlanCost(1000, 1)).toBeCloseTo(0, 10)
  })

  it('compares edges: Aviator at 97% costs three times Crash at 99%', () => {
    expect(getEdgeRatio(0.97, 0.99)).toBeCloseTo(3, 10)
    expect(getEdgeRatio(0.99, 0.99)).toBeCloseTo(1, 10)
    expect(getEdgeRatio(0.96, 0.99)).toBeCloseTo(4, 10)
    expect(getEdgeRatio(1, 1)).toBe(1)
    expect(getEdgeRatio(0.99, 1)).toBe(Number.POSITIVE_INFINITY)
  })

  it('matches the simulation: the expected result is the edge times the mean amount wagered', () => {
    const summary = runSimulation({ ...getDefaultConfig('crash', 'martingale'), sessions: 2000 })
    expect(summary.expectedProfit).toBeCloseTo(getPlanCost(summary.meanWagered, summary.rtp), 1)
  })
})

describe('same plan on other versions of a mechanic', () => {
  it('dice and plinko honour a declared RTP', () => {
    expect(measureRtp({ chance: 49.5, game: 'dice', rtp: 0.97 })).toBeCloseTo(0.97, 2)
    expect(measureRtp({ game: 'plinko', risk: 'medium', rows: 12, rtp: 0.97 })).toBeCloseTo(0.97, 1)
    expect(measureRtp({ chance: 49.5, game: 'dice' })).toBeCloseTo(0.99, 2)
  })

  it('differs only by RTP: the better return wins more sessions and costs less', () => {
    const config = { ...getDefaultConfig('crash', 'flat'), maxRounds: 200, sessions: 4000 }
    const target = { cashout: 2, game: 'crash' as const }
    const results = compareVersions({ ...config, target }, [
      { id: 'aviator', rtp: 0.97 },
      { id: 'own', rtp: 0.99 },
    ])
    expect(results.map((result) => result.id)).toEqual(['own', 'aviator'])
    const [own, aviator] = results
    if (!own || !aviator) {
      throw new Error('two versions expected')
    }
    expect(own.returnedPer100).toBeCloseTo(99, 10)
    expect(own.profitableShare).toBeGreaterThan(aviator.profitableShare)
    expect(own.expectedProfit).toBeGreaterThan(aviator.expectedProfit)
    expect(own.expectedProfit).toBeLessThan(0)
  })
})

describe('tactics on the same rounds', () => {
  it('ranks by goal share and keeps the expected loss negative for every system', () => {
    const config = { ...getDefaultConfig('crash', 'flat'), sessions: 3000 }
    const results = compareTactics(config, ['flat', 'martingale', 'fibonacci'])
    expect(results).toHaveLength(3)
    for (let index = 1; index < results.length; index++) {
      expect(results[index - 1]?.goalShare ?? 0).toBeGreaterThanOrEqual(results[index]?.goalShare ?? 0)
    }
    for (const result of results) {
      expect(result.expectedProfit).toBeLessThan(0)
      expect(result.goalShare).toBeGreaterThanOrEqual(0)
      expect(result.goalShare).toBeLessThanOrEqual(1)
    }
  })

  it('counts the goal as the profit target when there is one, else as ending ahead', () => {
    const summary = runSimulation({ ...getDefaultConfig('dice', 'martingale'), sessions: 2000 })
    expect(getGoalShare(summary, true)).toBeCloseTo(summary.ends.takeProfit / 2000, 10)
    expect(getGoalShare(summary, false)).toBe(summary.profitableShare)
  })
})

describe('confidence of a live estimate', () => {
  it('contains the share and narrows as sessions grow', () => {
    const small = getWilsonInterval(64, 100)
    const large = getWilsonInterval(6400, 10_000)
    expect(small.low).toBeLessThan(0.64)
    expect(small.high).toBeGreaterThan(0.64)
    expect(large.high - large.low).toBeLessThan(small.high - small.low)
    expect(large.high - large.low).toBeCloseTo(0.0188, 3)
    expect(getWilsonInterval(0, 0)).toEqual({ high: 1, low: 0 })
  })
})

describe('forecast for the next rounds', () => {
  it('chance to finish 10 flat rounds ahead matches the binomial tail', () => {
    const rtp = 0.97
    const chance = rtp / 2
    const binomial = (n: number, k: number): number => {
      let value = 1
      for (let index = 1; index <= k; index += 1) {
        value = (value * (n - k + index)) / index
      }
      return value
    }
    // Ten bets of 1 at ×2 end ahead with 6 or more hits: 2 × hits − 10 > 0.
    const expected = Array.from({ length: 5 }, (_, index) => index + 6).reduce(
      (sum, hits) => sum + binomial(10, hits) * chance ** hits * (1 - chance) ** (10 - hits),
      0,
    )
    const summary = runSimulation({
      bankroll: 100,
      baseBet: 1,
      maxBet: null,
      maxRounds: 10,
      seed: 5,
      sessions: 40_000,
      stopLoss: null,
      strategy: 'flat',
      takeProfit: null,
      target: { cashout: 2, game: 'crash', rtp },
    })
    expect(Math.abs(summary.profitableShare - expected)).toBeLessThan(0.01)
  })

  it('drawn rounds show the outcome the model paid', () => {
    const rounds = drawRounds({ cashout: 3, game: 'crash', rtp: 0.97 }, 9, 2000)
    for (const round of rounds) {
      const view = getRoundView('multiplier', round, 0.97)
      expect(view.hit).toBe(round.payout > 1)
      expect(view.value >= 3).toBe(round.payout > 1)
    }
    const hits = rounds.filter((round) => round.payout > 1).length / rounds.length
    expect(hits).toBeCloseTo(0.97 / 3, 1)
  })

  it('a Plinko board pays more than the stake on the slots above ×1', () => {
    const game = LAB_GAMES.plinko
    for (const target of game.targets) {
      const chance = getTargetChance(game, target, 0.97)
      expect(chance).toBeGreaterThan(0)
      expect(chance).toBeLessThan(1)
    }
  })
})

describe('forecast plan', () => {
  const crash = getPredictorBets(LAB_GAMES.crash, 0.99)
  const input = {
    bankroll: 100,
    bets: crash,
    seed: 11,
    sessions: 1500,
    strategy: 'flat',
    tiers: PLAN_TIERS,
  } as const

  it('mixes safe, medium and long-shot bets in the published counts', () => {
    const { picks } = buildPlan(input)
    expect(picks).toHaveLength(10)
    const tiers = picks.map((pick) => crash[pick]?.tier)
    expect(tiers.filter((tier) => tier === 'good')).toHaveLength(PLAN_TIERS.good)
    expect(tiers.filter((tier) => tier === 'fair')).toHaveLength(PLAN_TIERS.fair)
    expect(tiers.filter((tier) => tier === 'bad')).toHaveLength(PLAN_TIERS.bad)
    expect(buildPlan(input).picks).toEqual(picks)
  })

  it('a flat plan of one cash-out matches the binomial tail', () => {
    const chance = 0.99 / 1.5
    const binomial = (n: number, k: number): number => {
      let value = 1
      for (let index = 1; index <= k; index += 1) {
        value = (value * (n - k + index)) / index
      }
      return value
    }
    // Ten bets of 1 at ×1.5 end ahead with 7 or more hits: 0.5 × hits − (10 − hits) > 0.
    const expected = [7, 8, 9, 10].reduce(
      (sum, hits) => sum + binomial(10, hits) * chance ** hits * (1 - chance) ** (10 - hits),
      0,
    )
    const pick = crash.findIndex((bet) => bet.id === 'x1.5')
    const models = crash.map((bet) => createGameModel(bet.target))
    const share = getPlanShare(Array<number>(10).fill(pick), input, models, 40_000, 3)
    expect(Math.abs(share - expected)).toBeLessThan(0.01)
  })

  it('reports the chance with and without the long shots on fresh sessions', () => {
    const result = buildPlan(input)
    const models = crash.map((bet) => createGameModel(bet.target))
    expect(result.share).toBe(getPlanShare(result.picks, input, models, 20_000, input.seed + 7919))
    expect(result.shareWithoutBad).toBe(getPlanShare(result.picks, input, models, 20_000, input.seed + 7919, true))
  })

  it('every bet of a tier pays what its tier promises', () => {
    for (const bet of getPredictorBets(LAB_GAMES.roulette, 36 / 37)) {
      const chance = createGameModel(bet.target).winChance
      expect(chance).toBeCloseTo(36 / 37 / bet.multiplier, 9)
    }
    const spot = getRouletteSpot('corner', 5)
    const [first] = spot.numbers
    expect(spot.numbers).toEqual([first, (first ?? 0) + 1, (first ?? 0) + 3, (first ?? 0) + 4])
    expect(getRouletteSpot('straight', 5)).toEqual(getRouletteSpot('straight', 5))
  })
})

describe('predictor games', () => {
  it('forecasts only Spinarium Originals with a lab model of their mechanic', () => {
    expect(PREDICTOR_ORIGINALS.map((game) => game.alias).toSorted()).toEqual([
      'aviaspin',
      'crash',
      'dice',
      'plinko',
      'plinko-aqua',
      'roulette',
      'tower',
    ])
    for (const game of PREDICTOR_ORIGINALS) {
      const play = toPlayGame(game)
      expect(game.original).toBe(true)
      expect(play.model).toBeUndefined()
      expect(play.targets.length).toBeGreaterThan(1)
      expect(getPrimary(play).own).toBe(true)
    }
  })

  it('every predictor page plays its own Spinarium Original', () => {
    expect(PREDICTOR_GAMES.map((id) => getPredictorGame(id)?.alias)).toEqual(['aviaspin', 'tower'])
    // Merged landings redirect to the game page; their Original is still forecast on the hub.
    expect(MERGED_PREDICTOR_GAMES.map((id) => getPredictorGame(id)?.alias)).toEqual(['tower', 'roulette'])
    expect(getPredictorGame('crash')?.alias).toBe('crash')
    expect(getPredictorGame('keno')).toBeUndefined()
  })

  it('links an Original to its predictor landing, else to the hub', () => {
    const path = (alias: string): string | undefined => getPredictorPath({ alias })
    expect(path('aviaspin')).toBe('/aviator/predictor')
    expect(path('tower')).toBe('/mines/predictor')
    expect(path('roulette')).toBe('/ai-predictor#game=roulette')
    expect(path('keno')).toBeUndefined()
  })
})

describe('any catalogue game', () => {
  const find = (alias: string): CatalogGame => {
    const game = FEATURED_GAMES.find((item) => item.alias === alias)
    if (!game) {
      throw new Error(`no featured game ${alias}`)
    }
    return game
  }

  it('plays each game by the closest model', () => {
    expect(toPlayGame(find('poggiplay-frozenmines')).mechanic).toBe('Mines')
    expect(toPlayGame(find('aviaspin')).mechanic).toBe('Aviator')
    expect(toPlayGame(find('poggiplay-chickencurry')).mechanic).toBe('Chicken Road')
    // A slot is a slot even when its name sounds like another mechanic.
    expect(toPlayGame(find('poggiplay-chickenrun')).model).toBe('slot')
    expect(toPlayGame(find('poggiplay-indianamines')).model).toBe('slot')
    expect(toPlayGame(find('keno')).model).toBe('odds')
    expect(toPlayGame(find('poggiplay-penalty-cup')).model).toBe('odds')
  })

  it('plays the game itself first, at its own RTP, and compares it with another game', () => {
    for (const game of FEATURED_GAMES) {
      const play = toPlayGame(game)
      const primary = getPrimary(play)
      expect(primary.id).toBe(game.alias)
      expect(primary.rtp).toBeCloseTo(getGameRtp(game), 10)
      expect(primary.path).toBeTruthy()
      expect(play.versions.length).toBeGreaterThan(1)
      expect(new Set(play.versions.map((version) => version.id)).size).toBe(play.versions.length)
      const config = getLabConfig(play, getDefaultPlan(play), primary.rtp)
      expect(config.target.rtp).toBeCloseTo(primary.rtp, 10)
    }
  })

  it('a slot pays back its RTP and wins as often as its paytable says', () => {
    const play = toPlayGame(find('poggiplay-blueberry'))
    const rtp = getPrimary(play).rtp
    const target = getLabConfig(play, getDefaultPlan(play), rtp).target
    expect(target).toEqual({ game: 'slot', rtp, volatility: 'medium' })
    const model = createGameModel(target)
    const rng = createRng(3)
    let paid = 0
    let wins = 0
    for (let round = 0; round < ROUNDS; round++) {
      const payout = model.play(rng)
      paid += payout
      wins += payout > 1 ? 1 : 0
    }
    expect(model.rtp).toBeCloseTo(rtp, 10)
    // Rare ×500 wins make the measured return noisy: 1M spins land within ±0.02.
    expect(Math.abs(paid / ROUNDS - rtp)).toBeLessThan(0.02)
    expect(wins / ROUNDS).toBeCloseTo(getTargetChance(play, play.targets[0] ?? { id: 'spin' }, rtp), 2)
  })

  it('lists the most-played games as the catalogue has them: the lab picks first, by players online', () => {
    const rows = new Map((catalog.games as CatalogRow[]).map((row) => [row[5], row]))
    const players = new Map(popular.games.map((game) => [game.alias, game.players]))
    const top = getPopular(100)
    expect(top.length).toBe(popular.games.length)
    for (const game of top) {
      expect(rows.get(game.alias)?.[1]).toBe(game.title)
      expect(rows.get(game.alias)?.[4]).toBe(game.rtp)
    }
    const own = top.filter((game) => game.original || game.provider === 'PoggiPlay')
    // The lab's own picks come first and each group is ordered by players online.
    expect(top.slice(0, own.length)).toEqual(own)
    for (const group of [own, top.slice(own.length)]) {
      const counts = group.map((game) => players.get(game.alias) ?? 0)
      expect(counts).toEqual(counts.toSorted((left, right) => right - left))
    }
    expect(getPopular(5, 'slots').every((game) => game.category === 'slots')).toBe(true)
    expect(getPopular(5, 'quick').some((game) => game.category === 'slots')).toBe(false)
    const byRtp = getPopular(100, 'rtp').map((game) => getGameRtp(game))
    expect(byRtp).toEqual(byRtp.toSorted((left, right) => right - left))
  })

  it('opens the tools on the most-played short-round game, played by a lab mechanic', () => {
    const play = getDefaultGame()
    expect(play.id).toBe(getPopular(1, 'quick')[0]?.alias)
    expect(play.model).toBeUndefined()
    expect(play.targets.length).toBeGreaterThan(1)
  })

  it('a fixed-odds game reaches ×M with chance RTP ÷ M', () => {
    const play = toPlayGame(find('keno'))
    const rtp = getPrimary(play).rtp
    for (const target of play.targets) {
      const multiplier = target.multiplier ?? 0
      expect(getTargetChance(play, target, rtp)).toBeCloseTo(rtp / multiplier, 10)
      const config = getLabConfig(play, { ...getDefaultPlan(play), target: target.id }, rtp)
      expect(config.target).toEqual({ cashout: multiplier, game: 'crash', rtp })
    }
  })
})

describe('daily conditions', () => {
  it('are the same for the same UTC date and change across days', () => {
    const morning = new Date(Date.UTC(2026, 11, 9, 1))
    const evening = new Date(Date.UTC(2026, 11, 9, 23))
    expect(getDailySeed(morning)).toBe(20_261_209)
    expect(getDailyConditions(evening)).toEqual(getDailyConditions(morning))
    const week = Array.from({ length: 7 }, (_, index) => {
      const { game, maxRounds, takeProfit } = getDailyConditions(new Date(Date.UTC(2026, 11, 9 + index)))
      return `${game} ${takeProfit} ${maxRounds}`
    })
    expect(new Set(week).size).toBeGreaterThan(3)
    expect(getDailySeed(getPreviousDay(morning))).toBe(20_261_208)
  })

  it('counts down to the next UTC midnight', () => {
    expect(getMsToNextDay(new Date(Date.UTC(2026, 11, 9, 23, 59, 59)))).toBe(1000)
    expect(getMsToNextDay(new Date(Date.UTC(2026, 11, 9)))).toBe(86_400_000)
  })
})

describe('odds tables', () => {
  it('cash-out rows are RTP ÷ N per round, its cube for three in a row and 1 − (1 − p)^10 over ten rounds', () => {
    const rows = getCashoutTable(0.97)
    expect(rows.map((row) => row.multiplier)).toEqual([...CASHOUT_TABLE_MULTIPLIERS])
    const double = rows.find((row) => row.multiplier === 2)
    expect(double?.chance).toBeCloseTo(0.485, 10)
    expect(double?.streak).toBeCloseTo(0.485 ** 3, 10)
    expect(double?.inWindow).toBeCloseTo(1 - 0.515 ** 10, 10)
    expect(rows.find((row) => row.multiplier === 10)?.chance).toBeCloseTo(0.097, 10)
    // A higher RTP raises every chance in the same proportion (Crash 99% against Aviator 97%).
    expect(getCashoutTable(0.99)[3]?.chance).toBeCloseTo(0.495, 10)
  })

  it('mines cells are the hypergeometric chance C(25 − m, k) ÷ C(25, k) and the model payout RTP ÷ chance', () => {
    const table = getMinesTable(0.97)
    expect(table.map((row) => row.tiles)).toEqual([...MINES_TABLE_TILES])
    const cell = (tiles: number, mines: number): MinesCell | undefined =>
      table.find((row) => row.tiles === tiles)?.cells[MINES_TABLE_MINES.indexOf(mines as never)]
    // 3 mines, 5 tiles: C(22, 5) ÷ C(25, 5) = 26,334 ÷ 53,130.
    expect(cell(5, 3)?.chance).toBeCloseTo(26_334 / 53_130, 12)
    expect(cell(5, 3)?.payout).toBeCloseTo(0.97 / (26_334 / 53_130), 10)
    // 1 mine, 24 tiles: only the board where the mine is the last tile, 1 in 25.
    expect(cell(24, 1)?.chance).toBeCloseTo(1 / 25, 12)
    // One tile past 20 mines: 5 safe tiles of 25.
    expect(cell(1, 20)?.chance).toBeCloseTo(0.2, 12)
    // More tiles than safe ones: no cell.
    expect(cell(6, 20)).toBeUndefined()
    expect(cell(24, 3)).toBeUndefined()
    // Chances fall as more tiles are opened, in every column.
    for (const index of MINES_TABLE_MINES.keys()) {
      const column = table.map((row) => row.cells[index]?.chance).filter((value) => value !== undefined)
      expect(column).toEqual([...column].sort((left, right) => right - left))
    }
  })
})
