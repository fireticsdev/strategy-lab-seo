// Games of the site and how the analysis plays them. Every page game is compared with other versions of the
// same mechanic: RTP from the Spinarium catalogue snapshot (public/data/catalog.json, 9 December 2026) and the
// Spinarium API (games/original_list: Crash, Dice, Plinko, Tower, Aviaspin, Roulette list 99%).
//
// One model covers every cash-out game: a round reaches ×M with chance RTP ÷ M (Aviator, Crash, Limbo, Dice,
// Mines, Chicken Road; a roulette bet paying ×M is the same with RTP 36/37 on a single-zero wheel). Plinko uses
// its board model. So two versions of a mechanic differ only in their RTP, as in compareVersions.
// Any other catalogue game becomes a LabGame in data/catalog.ts: the closest lab mechanic, the generic slot
// model or a fixed-odds bet, at the game's own RTP.
import type { RtpTarget } from '../utils/sim/compare'
import type { SimulationConfig } from '../utils/sim/run'
import type { CatalogGame } from './catalog'
import type { StrategyId } from './site'

import { drawProbability } from '../utils/sim/draw'
import { getPlinkoTable, type PlinkoRisk } from '../utils/sim/games'
import { createSlotModel, type Volatility } from '../utils/sim/slot'

export type InfoPageId = (typeof INFO_PAGE_IDS)[number]
export interface LabGame {
  /** The catalogue game behind it, for games outside the eight lab pages. */
  catalog?: CatalogGame
  cover: string
  /** LabGameId for the lab pages, the catalogue alias for any other game. */
  id: string
  /** Lab mechanic a catalogue game is played with, e.g. Mines for a mines game of another provider. */
  mechanic?: string
  /**
   * How a round is modelled when it is not a lab mechanic: the generic slot paytable or a fixed-odds bet that
   * pays ×M with chance RTP ÷ M.
   */
  model?: 'odds' | 'slot'
  /** Version id of the game the page is about: the analysis plays it first. */
  primary: string
  round: LabRoundKind
  /** The own Spinarium game is a similar mechanic, not the same one (Tower against Mines). */
  similar?: boolean
  /**
   * Provider page that states the RTP of the page game, checked on 17 December 2026 (TaDa Gaming has none for Mines).
   * RTP of every version: catalogue and API above.
   */
  source?: LabSource
  targets: LabTarget[]
  title: string
  /** Versions of the mechanic, the page game and the Spinarium original among them. */
  versions: LabVersion[]
  /** Paytable shape of the slot model. */
  volatility?: Volatility
}
export type LabGameId = 'aviator' | 'chicken-road' | 'crash' | 'dice' | 'limbo' | 'mines' | 'plinko' | 'roulette'
export type LabGoal = 'double' | 'half' | 'long'

/** How the analysis shows single rounds. */
export type LabRoundKind = 'dice' | 'multiplier' | 'plinko' | 'roulette' | 'slot' | 'steps'

/** A page that states a number shown on the site. */
export interface LabSource {
  href: string
  title: string
}

export interface LabTarget {
  id: string
  /** Mines on the 25-tile board and safe tiles opened before cashing out. */
  mines?: { mines: number; tiles: number }
  /** Cash-out multiplier; for Mines it follows from the board and the page game's RTP. */
  multiplier?: number
  plinko?: PlinkoRisk
  roulette?: 'dozen' | 'red' | 'straight'
}

export interface LabVersion {
  cover: string
  id: string
  /** RTP as the Spinarium API lists it while the game rules are not confirmed by the backend. */
  note?: 'api'
  /** Spinarium original: the call to action leads to `path`. */
  own?: boolean
  path?: string
  provider: string
  /** Return to player, 0..1. */
  rtp: number
  title: string
}

/** Bankroll in simulation units; one unit is 1% of the visitor's budget. */
export const LAB_UNITS = 100
export const LAB_ROUNDS = 200
export const LAB_SESSIONS = 10_000
/** Sessions behind the numbers prerendered into the HTML (same seed, a smaller run). */
export const LAB_PRERENDER_SESSIONS = 4000
export const LAB_SEED = 20261209

/** Budget presets in USD; the visitor can also type any amount within LAB_BUDGET_LIMITS. */
export const LAB_BUDGETS = [10, 20, 50, 100] as const
export const LAB_BUDGET_LIMITS = { max: 100_000, min: 1 } as const
/** Sessions each strategy plays while the pickers and the comparison search for the best one. */
export const LAB_SEARCH_SESSIONS = 2000
/** Fresh sessions the strategy picker plays again for each of its three best strategies. */
export const LAB_CHECK_SESSIONS = 10_000
/** Bet per round of the predictor in USD: presets and the range a typed amount must stay in. */
export const LAB_BETS = [1, 2, 5, 10] as const
export const LAB_BET_LIMITS = { max: 10_000, min: 0.1 } as const
export const LAB_GOALS: LabGoal[] = ['half', 'double', 'long']
export const LAB_TACTICS: StrategyId[] = ['flat', 'martingale', 'fibonacci', 'dalembert', 'paroli']
export const ALL_TACTICS: StrategyId[] = [...LAB_TACTICS, 'labouchere', 'oscars-grind', 'one-three-two-six']
export const TACTIC_PAGES: StrategyId[] = [
  'martingale',
  'fibonacci',
  'dalembert',
  'paroli',
  'labouchere',
  'one-three-two-six',
]

const GOAL_PROFIT: Record<LabGoal, null | number> = { double: 100, half: 50, long: null }
const ROULETTE_PAYOUT = { dozen: 3, red: 2, straight: 36 } as const
const ROULETTE_TABLE_LIMIT = 500

const CDN = 'https://usercontent.cc/i/s4'
const ART = '/art/originals'

const own = (id: string, title: string, path: string, cover: string, note?: 'api'): LabVersion => ({
  cover,
  id,
  note,
  own: true,
  path,
  provider: 'Spinarium',
  rtp: 0.99,
  title,
})
const market = (id: string, title: string, provider: string, rtp: number, cover: string): LabVersion => ({
  cover: `${CDN}/${cover}`,
  id,
  provider,
  rtp,
  title,
})

export const multipliers = (...values: number[]): LabTarget[] =>
  values.map((multiplier) => ({ id: `x${multiplier}`, multiplier }))

export const LAB_GAMES: Record<LabGameId, LabGame> = {
  aviator: {
    cover: `${CDN}/spribe/aviator.webp`,
    id: 'aviator',
    primary: 'spribe-aviator',
    round: 'multiplier',
    source: { href: 'https://spribe.co/games/aviator', title: 'SPRIBE · Aviator' },
    targets: multipliers(1.5, 2, 3, 10),
    title: 'Aviator',
    versions: [
      market('spribe-aviator', 'Aviator', 'Spribe', 0.97, 'spribe/aviator.webp'),
      own('aviaspin', 'Aviaspin', '/aviaspin', `${ART}/aviaspin.webp`),
      market('bgaming-space-xy', 'Space XY', 'BGaming', 0.97, 'bgmng/SpaceXY.webp'),
    ],
  },
  'chicken-road': {
    cover: `${CDN}/inout/ChikenRoad.webp`,
    id: 'chicken-road',
    primary: 'inout-chicken-road',
    round: 'steps',
    similar: true,
    source: { href: 'https://inout.games/game/chicken-road', title: 'InOut Games · Chicken Road' },
    targets: multipliers(1.5, 2, 3, 5),
    title: 'Chicken Road',
    versions: [
      market('inout-chicken-road', 'Chicken Road', 'InOut', 0.98, 'inout/ChikenRoad.webp'),
      own('tower', 'Tower', '/tower', `${ART}/tower.webp`),
      market('inout-chicken-road-2', 'Chicken Road 2.0', 'InOut', 0.955, 'inout/ChickenRoad2.webp'),
    ],
  },
  crash: {
    cover: `${ART}/crash.webp`,
    id: 'crash',
    primary: 'crash',
    round: 'multiplier',
    targets: multipliers(1.5, 2, 3, 10),
    title: 'Crash',
    versions: [
      own('crash', 'Crash', '/crash', `${ART}/crash.webp`),
      market('spribe-aviator', 'Aviator', 'Spribe', 0.97, 'spribe/aviator.webp'),
      market('bgaming-space-xy', 'Space XY', 'BGaming', 0.97, 'bgmng/SpaceXY.webp'),
    ],
  },
  dice: {
    cover: `${ART}/dice.webp`,
    id: 'dice',
    primary: 'spribe-dice',
    round: 'dice',
    source: { href: 'https://spribe.co/games/dice', title: 'SPRIBE · Dice' },
    targets: multipliers(2, 3, 5, 10),
    title: 'Dice',
    versions: [
      market('spribe-dice', 'Dice', 'Spribe', 0.97, 'spribe/dice.webp'),
      own('dice', 'Dice', '/dice', `${ART}/dice.webp`),
      market('hacksaw-dice', 'Dice', 'Hacksaw', 0.96, 'hacksaw/Dice96.webp'),
    ],
  },
  limbo: {
    cover: `${CDN}/bgmng/Limbo.webp`,
    id: 'limbo',
    primary: 'bgaming-limbo',
    round: 'multiplier',
    source: { href: 'https://bgaming.com/games/limbo-xy', title: 'BGaming · Limbo XY' },
    targets: multipliers(1.5, 2, 3, 10),
    title: 'Limbo',
    versions: [
      market('bgaming-limbo', 'Limbo XY', 'BGaming', 0.97, 'bgmng/Limbo.webp'),
      own('crash', 'Crash', '/crash', `${ART}/crash.webp`),
      market('galaxsys-limbo', 'Limbo Crash', 'Galaxsys', 0.98, 'galaxsys/LimboCrash.webp'),
      market('hacksaw-limbo', 'Limbo', 'Hacksaw', 0.96, 'hacksaw/Limbo96.webp'),
    ],
  },
  mines: {
    cover: `${CDN}/tadagaming/Mines.webp`,
    id: 'mines',
    primary: 'tada-mines',
    round: 'steps',
    similar: true,
    targets: [
      { id: 'm3t2', mines: { mines: 3, tiles: 2 } },
      { id: 'm3t5', mines: { mines: 3, tiles: 5 } },
      { id: 'm5t5', mines: { mines: 5, tiles: 5 } },
      { id: 'm10t3', mines: { mines: 10, tiles: 3 } },
    ],
    title: 'Mines',
    versions: [
      market('tada-mines', 'Mines', 'TaDa Gaming', 0.97, 'tadagaming/Mines.webp'),
      own('tower', 'Tower', '/tower', `${ART}/tower.webp`),
      market('inout-hot-mines', 'Hot Mines', 'InOut', 0.97, 'inout/HotMines.webp'),
    ],
  },
  plinko: {
    cover: `${CDN}/spribe/plinko.webp`,
    id: 'plinko',
    primary: 'spribe-plinko',
    round: 'plinko',
    source: { href: 'https://spribe.co/games/plinko', title: 'SPRIBE · Plinko' },
    targets: [
      { id: 'low', plinko: 'low' },
      { id: 'medium', plinko: 'medium' },
      { id: 'high', plinko: 'high' },
    ],
    title: 'Plinko',
    versions: [
      market('spribe-plinko', 'Plinko', 'Spribe', 0.97, 'spribe/plinko.webp'),
      own('plinko', 'Plinko', '/plinko', `${ART}/plinko.webp`),
      market('bgaming-plinko', 'Plinko', 'BGaming', 0.99, 'bgmng/Plinko.webp'),
      market('hacksaw-plinko', 'Plinko', 'Hacksaw', 0.9602, 'hacksaw/Plinko.webp'),
    ],
  },
  roulette: {
    cover: `${CDN}/bgmng/EuropeanRoulette.webp`,
    id: 'roulette',
    primary: 'bgaming-roulette',
    round: 'roulette',
    source: { href: 'https://bgaming.com/games/european-roulette', title: 'BGaming · European Roulette' },
    targets: [
      { id: 'red', roulette: 'red' },
      { id: 'dozen', roulette: 'dozen' },
      { id: 'straight', roulette: 'straight' },
    ],
    title: 'Roulette',
    versions: [
      market('bgaming-roulette', 'European Roulette', 'BGaming', 36 / 37, 'bgmng/EuropeanRoulette.webp'),
      own('roulette', 'Roulette', '/roulette', `${ART}/roulette.webp`, 'api'),
      market('habanero-roulette', 'Roulette', 'Habanero', 0.9865, 'habanero/EURoulette.webp'),
      market('spinomenal-roulette', 'European Roulette', 'Spinomenal', 0.96, 'spnmnl/EuropeanRoulette.webp'),
    ],
  },
}

export const LAB_GAME_IDS: LabGameId[] = [
  'aviator',
  'mines',
  'chicken-road',
  'plinko',
  'crash',
  'limbo',
  'dice',
  'roulette',
]
/**
 * Games with a predictor landing (`/<game>/predictor`), linked from the game page, the hub, the footer and the game
 * sheet. Chicken Road and Roulette had one too; they were merged into their game pages (301 in nuxt.config).
 */
export const PREDICTOR_GAMES: LabGameId[] = ['aviator', 'mines']
/**
 * Game pages whose first screen is the one-round chance calculator instead of the short strategy answer: the main
 * search intent there is the odds of a round (crash odds, mines probability, plinko probability per slot).
 */
export const CALCULATOR_FIRST_GAMES: LabGameId[] = ['aviator', 'crash', 'mines', 'plinko']
/**
 * Game pages with the printable odds table under the analysis (`LabOddsTable`): every cash-out of a crash-type game,
 * every Mines board. Added one game at a time, where people search for the exact answer and the model is the page
 * game's own version (Plinko keeps its slot table in the calculator).
 */
export const ODDS_TABLE_GAMES: LabGameId[] = ['aviator', 'crash', 'mines']

/** Predictor landings merged into the game page: their old URLs redirect there. */
export const MERGED_PREDICTOR_GAMES: LabGameId[] = ['chicken-road', 'roulette']

/** Pages about the site itself, linked from the footer. */
export const INFO_PAGE_IDS = ['about', 'terms', 'responsible-gambling'] as const

/** Pages that exist but have nothing to rank for (an empty comparison list, the terms): noindex, not in the sitemap. */
export const NOINDEX_PAGE_IDS: string[] = ['compare', 'terms']

/** Every page of the site. Content files for other ids are ignored: not prerendered, not in the sitemap. */
export const LAB_PAGE_IDS: string[] = [
  'index',
  'games',
  ...LAB_GAME_IDS,
  ...PREDICTOR_GAMES.map((id) => `${id}/predictor`),
  'strategies',
  ...TACTIC_PAGES.map((id) => `strategies/${id}`),
  'picker',
  'analysis',
  'compare',
  'ai-predictor',
  'wagering-calculator',
  'methodology',
  'research/betting-systems',
  ...INFO_PAGE_IDS,
]

export interface LabPlan {
  budget: number
  /** Id of the LabGame. */
  game: string
  goal: LabGoal
  seed: number
  sessions: number
  strategy: StrategyId
  target: string
}

export function getDefaultPlan(game: LabGame, strategy: StrategyId = 'martingale'): LabPlan {
  return {
    budget: 100,
    game: game.id,
    goal: 'half',
    seed: LAB_SEED,
    sessions: LAB_SESSIONS,
    strategy,
    target: getDefaultTarget(game).id,
  }
}

export function getDefaultTarget(game: LabGame): LabTarget {
  return game.targets[1] ?? game.targets[0] ?? { id: 'x2', multiplier: 2 }
}

/** Goal as a share of the budget: 0.5 for +50%, 1 for doubling, 0 for "play longer". */
export function getGoalShareOfBudget(goal: LabGoal): number {
  return (GOAL_PROFIT[goal] ?? 0) / LAB_UNITS
}

/** Simulation of the plan in one version of the game, in units of 1% of the budget. */
export function getLabConfig(
  game: LabGame,
  plan: LabPlan,
  rtp: number,
  rounds: number = LAB_ROUNDS,
): SimulationConfig<RtpTarget> {
  const target = getLabTarget(game, plan.target)

  return {
    bankroll: LAB_UNITS,
    baseBet: 1,
    maxBet: target.roulette ? ROULETTE_TABLE_LIMIT : null,
    maxRounds: rounds,
    seed: plan.seed,
    sessions: plan.sessions,
    stopLoss: null,
    strategy: plan.strategy,
    takeProfit: GOAL_PROFIT[plan.goal],
    target: getRtpTarget(game, target, rtp),
  }
}

export function getLabGame(id: string): LabGame | undefined {
  return (LAB_GAMES as Record<string, LabGame | undefined>)[id]
}

export function getLabTarget(game: LabGame, id: string): LabTarget {
  return game.targets.find((target) => target.id === id) ?? getDefaultTarget(game)
}

export function getOwnVersion(game: LabGame): LabVersion | undefined {
  return game.versions.find((version) => version.own)
}

export function getPrimary(game: LabGame): LabVersion {
  return game.versions.find((version) => version.id === game.primary) ?? game.versions[0] ?? getFallbackVersion()
}

/** What the engine plays for this target at this RTP. */
export function getRtpTarget(game: LabGame, target: LabTarget, rtp: number): RtpTarget {
  if (game.model === 'slot') {
    return { game: 'slot', rtp, volatility: game.volatility ?? 'medium' }
  }
  if (target.plinko) {
    return { game: 'plinko', risk: target.plinko, rows: 12, rtp }
  }
  return { cashout: getTargetMultiplier(game, target), game: 'crash', rtp }
}

/** Chance that one round pays more than the stake: RTP ÷ multiplier, or the Plinko or slot payouts above ×1. */
export function getTargetChance(game: LabGame, target: LabTarget, rtp: number): number {
  if (game.model === 'slot') {
    return createSlotModel(rtp, game.volatility ?? 'medium').winChance
  }
  if (target.plinko) {
    const table = getPlinkoTable(12, target.plinko, rtp)
    return table.multipliers.reduce(
      (sum, multiplier, slot) => sum + (multiplier > 1 ? (table.probabilities[slot] ?? 0) : 0),
      0,
    )
  }
  return Math.min(1, rtp / getTargetMultiplier(game, target))
}

/** Cash-out multiplier of the target. Mines: the page game's payout for that board, RTP ÷ chance of the board. */
export function getTargetMultiplier(game: LabGame, target: LabTarget): number {
  if (game.model === 'slot') {
    return createSlotModel(getPrimary(game).rtp, game.volatility ?? 'medium').maxMultiplier
  }
  if (target.mines) {
    const chance = drawProbability(25, target.mines.mines, target.mines.tiles, 0)
    return Math.round((getPrimary(game).rtp / chance) * 100) / 100
  }
  if (target.roulette) {
    return ROULETTE_PAYOUT[target.roulette]
  }
  return target.multiplier ?? 2
}

function getFallbackVersion(): LabVersion {
  return { cover: '', id: 'model', provider: '', rtp: 0.97, title: '' }
}
