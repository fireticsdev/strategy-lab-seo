// Games of the Spinarium catalogue (public/data/catalog.json, games API snapshot of 2026-12-09) and how the lab
// plays any of them. A game with a lab mechanic (crash, mines, plinko, dice, roulette…) uses that model at its
// own RTP; a slot uses the generic slot model at its RTP and volatility; any other game is a fixed-odds bet
// that pays ×M with chance RTP ÷ M. Recommendations come from Spinarium Originals and PoggiPlay (FEATURED).
import type { Volatility } from '../utils/sim/slot'

import { labGameFor } from '../utils/game-route'
import { FEATURED_ROWS } from './featured'
import { ORIGINAL_GAMES } from './games'
import {
  getLabGame,
  getOwnVersion,
  getPrimary,
  LAB_GAMES,
  type LabGame,
  type LabVersion,
  multipliers,
  PREDICTOR_GAMES,
} from './lab'
import localCovers from './local-covers.json'
import { SLOTS } from './slots'

export interface CatalogGame {
  /** Spinarium url alias. */
  alias: string
  category: string
  demo: boolean
  icon: string
  id: number
  isNew: boolean
  original: boolean
  popular: boolean
  provider: string
  /** RTP in percent as the catalogue lists it. */
  rtp: null | number
  title: string
}

/** id, title, provider, category, RTP %, alias, demo (1/0), flags (n new, p popular, o original), icon. */
export type CatalogRow = [number, string, string, string, null | number, string, number, string, string?]

export type PlayModel = 'lab' | 'odds' | 'slot'

export const FEATURED_PROVIDER = 'PoggiPlay'
/** RTP used when the catalogue lists none. */
const DEFAULT_RTP = 0.96
/** Versions an analysis compares: the game and up to three others. */
const MAX_VERSIONS = 4

export const FEATURED_GAMES: CatalogGame[] = FEATURED_ROWS.map((row) => parseCatalogRow(row))
export const ORIGINALS: CatalogGame[] = FEATURED_GAMES.filter((game) => game.original)
/**
 * Spinarium Originals with an exact lab model of their mechanic (Crash, Aviaspin, Tower, Dice, Plinko, Roulette):
 * the only games the predictor forecasts, so its cash-outs, bets and rounds are the game's own.
 */
export const PREDICTOR_ORIGINALS: CatalogGame[] = ORIGINALS.filter((game) => getPlayModel(game) === 'lab')
export const POGGIPLAY: CatalogGame[] = FEATURED_GAMES.filter((game) => game.provider === FEATURED_PROVIDER)

/**
 * Recommended games with a local cover (scripts/local-covers.mjs): the CDN serves some as animated GIFs of up to
 * 800 KB or webp of up to 100 KB; the local copy is the first frame, at most 250 px, about 10 KB.
 */
const LOCAL_COVERS = new Set<string>(localCovers)

export function getGameCover(game: CatalogGame): string {
  if (game.original) {
    return ORIGINAL_GAMES.find((item) => item.id === game.alias)?.image ?? `/art/originals/${game.alias}.webp`
  }
  return LOCAL_COVERS.has(game.alias) ? `/art/covers/${game.alias}.webp` : game.icon
}

export function getGamePath(game: CatalogGame): string {
  return game.original ? `/${game.alias}` : `/game/${game.alias}`
}

export function getGameRtp(game: CatalogGame): number {
  return game.rtp === null ? DEFAULT_RTP : game.rtp / 100
}

/** Volatility the provider publishes (data/slots.ts), when it does. */
export function getGameVolatility(game: CatalogGame): undefined | Volatility {
  return SLOTS.find((slot) => slot.id === game.alias)?.volatility
}

export function getPlayModel(game: CatalogGame): PlayModel {
  if (game.category === 'slots') {
    return 'slot'
  }
  return labGameFor(game) ? 'lab' : 'odds'
}

/** Path of the game on Spinarium. */
/** The Original the predictor plays for an Original's alias or a lab page id (its own Spinarium game). */
export function getPredictorGame(id: string): CatalogGame | undefined {
  const lab = getLabGame(id)
  const alias = lab ? getOwnVersion(lab)?.id : id
  return PREDICTOR_ORIGINALS.find((game) => game.alias === alias)
}

/** Originals with a predictor landing of their own (`/<game>/predictor`, PREDICTOR_GAMES): Aviaspin and Tower. */
const PREDICTOR_LANDINGS: Record<string, string> = Object.fromEntries(
  PREDICTOR_GAMES.flatMap((id) => {
    const own = getOwnVersion(LAB_GAMES[id])

    return own ? [[own.id, `/${id}/predictor`]] : []
  }),
)

/**
 * The predictor page of a game: its landing when it has one, else the hub, which a click opens on that game
 * (usePredictorGame). Only the Spinarium Originals have a predictor, other games none.
 */
export function getPredictorPath(game: Pick<CatalogGame, 'alias'>): string | undefined {
  if (!PREDICTOR_ORIGINALS.some((item) => item.alias === game.alias)) {
    return undefined
  }

  return PREDICTOR_LANDINGS[game.alias] ?? `/ai-predictor#game=${game.alias}`
}

export function isFeatured(game: CatalogGame): boolean {
  return game.original || game.provider === FEATURED_PROVIDER
}

export function parseCatalogRow([
  id,
  title,
  provider,
  category,
  rtp,
  alias,
  demo,
  flags,
  icon,
]: CatalogRow): CatalogGame {
  return {
    alias,
    category,
    demo: demo === 1,
    icon: icon ?? '',
    id,
    isNew: flags.includes('n'),
    original: flags.includes('o'),
    popular: flags.includes('p'),
    provider,
    rtp,
    title,
  }
}

/** The catalogue game as a game the lab tools can play, compared with the closest Spinarium or PoggiPlay game. */
export function toPlayGame(game: CatalogGame): LabGame {
  const self = toVersion(game)
  const model = getPlayModel(game)
  const lab = labGameFor(game)

  if (model === 'lab' && lab) {
    const base = LAB_GAMES[lab]
    return {
      ...base,
      catalog: game,
      cover: self.cover,
      id: game.alias,
      mechanic: base.title,
      primary: game.alias,
      source: undefined,
      title: game.title,
      versions: withOthers(self, [getOwnVersion(base), getPrimary(base), ...base.versions]),
    }
  }

  if (model === 'slot') {
    const best = POGGIPLAY.filter((item) => item.category === 'slots' && item.alias !== game.alias).toSorted(
      (left, right) => getGameRtp(right) - getGameRtp(left),
    )[0]
    return {
      catalog: game,
      cover: self.cover,
      id: game.alias,
      model: 'slot',
      primary: game.alias,
      round: 'slot',
      targets: [{ id: 'spin' }],
      title: game.title,
      versions: withOthers(self, [best && toVersion(best)]),
      volatility: getGameVolatility(game) ?? 'medium',
    }
  }

  const dice = ORIGINALS.find((item) => item.alias === 'dice')
  // A fixed-odds bet has the same math as Dice: compared with the Spinarium and the SPRIBE Dice.
  return {
    catalog: game,
    cover: self.cover,
    id: game.alias,
    model: 'odds',
    primary: game.alias,
    round: 'multiplier',
    targets: multipliers(1.5, 2, 3, 5),
    title: game.title,
    versions: withOthers(self, [dice && toVersion(dice), getPrimary(LAB_GAMES.dice)]),
  }
}

function toVersion(game: CatalogGame): LabVersion {
  return {
    cover: getGameCover(game),
    id: game.alias,
    own: game.original || undefined,
    path: getGamePath(game),
    provider: game.original ? 'Spinarium' : game.provider,
    rtp: getGameRtp(game),
    title: game.title,
  }
}

/** The game first, then up to MAX_VERSIONS − 1 other versions, each once. */
function withOthers(self: LabVersion, others: (LabVersion | undefined)[]): LabVersion[] {
  const list = [self]
  for (const version of others) {
    if (version && list.length < MAX_VERSIONS && !list.some((item) => item.id === version.id)) {
      list.push(version)
    }
  }
  return list
}
