// What people play right now: Spinarium's games ordered by players online, a snapshot of its public games API
// (data/popular.json, written by scripts/fetch-popular.mjs; `checked` is the moment it was read). The count is only
// the order of the lists: the site shows each game's RTP, the number a strategy depends on. The lab's own picks
// come first (Spinarium Originals and PoggiPlay); the most-played games of other providers only fill a list when
// its own run out.
import { type CatalogGame, FEATURED_GAMES, getGameRtp, isFeatured, toPlayGame } from './catalog'
import { LAB_GAMES, type LabGame } from './lab'
import snapshot from './popular.json'

export type PopularKind = 'all' | 'quick' | 'rtp' | 'slots'

/** Most played first; a featured game is the same object the catalogue bundles (data/featured.ts). */
const PLAYED: CatalogGame[] = snapshot.games.map(
  (game): CatalogGame => FEATURED_GAMES.find((item) => item.alias === game.alias) ?? game,
)

/**
 * The game the tools open with: the most-played short-round game, where a betting system has several bets to
 * choose from (a slot has one).
 */
export function getDefaultGame(): LabGame {
  const top = getPopular(1, 'quick')[0]
  return top ? toPlayGame(top) : LAB_GAMES.aviator
}

/**
 * The most-played games: Spinarium Originals and PoggiPlay, most played first, then other providers' games when
 * fewer than `limit` of the lab's own match. `quick` keeps short-round games (everything but slots), `slots` the
 * slots, `rtp` orders the lab's own played games by RTP, highest first.
 */
export function getPopular(limit: number, kind: PopularKind = 'all'): CatalogGame[] {
  if (kind === 'rtp') {
    // toSorted is stable: games with the same RTP keep their place by players.
    return PLAYED.filter((game) => isFeatured(game))
      .toSorted((left, right) => getGameRtp(right) - getGameRtp(left))
      .slice(0, limit)
  }
  const matches = PLAYED.filter((game) => kind === 'all' || (kind === 'slots') === (game.category === 'slots'))
  return [...matches.filter((game) => isFeatured(game)), ...matches.filter((game) => !isFeatured(game))].slice(
    0,
    limit,
  )
}
