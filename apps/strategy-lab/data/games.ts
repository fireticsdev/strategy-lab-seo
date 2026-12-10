// Spinarium Originals as the casino lobby lists them (api.spinarium5.com/games/original_list, 2026-12-09).
// `lab` links a game to its simulator; games without one are shown as coming to the lab.
// Covers are local copies of the catalogue art (public/art/originals) with the small "SPINARIUM" line under
// the title removed; art, title, colours and size are unchanged (2026-12-09).
import type { GameId } from './site'

export interface OriginalGame {
  id: string
  image: string
  lab: GameId | null
  /** Path on Spinarium. */
  path: string
  title: string
}

export const ORIGINAL_GAMES: OriginalGame[] = [
  {
    id: 'roulette',
    image: '/art/originals/roulette.webp',
    lab: 'roulette',
    path: '/roulette',
    title: 'Roulette',
  },
  {
    id: 'crash',
    image: '/art/originals/crash.webp',
    lab: 'crash',
    path: '/crash',
    title: 'Crash',
  },
  {
    id: 'dice',
    image: '/art/originals/dice.webp',
    lab: 'dice',
    path: '/dice',
    title: 'Dice',
  },
  {
    id: 'plinko',
    image: '/art/originals/plinko.webp',
    lab: 'plinko',
    path: '/plinko',
    title: 'Plinko',
  },
  {
    id: 'aviaspin',
    image: '/art/originals/aviaspin.webp',
    lab: null,
    path: '/aviaspin',
    title: 'Aviaspin',
  },
  {
    id: 'tower',
    image: '/art/originals/tower.webp',
    lab: null,
    path: '/tower',
    title: 'Tower',
  },
  {
    id: 'double',
    image: '/art/originals/double.webp',
    lab: null,
    path: '/double',
    title: 'Double',
  },
  { id: 'keno', image: '/art/originals/keno.webp', lab: null, path: '/keno', title: 'Keno' },
  {
    id: 'plinko-aqua',
    image: '/art/originals/plinko-aqua.webp',
    lab: null,
    path: '/plinko-aqua',
    title: 'Plinko Aqua',
  },
  {
    id: 'wheel',
    image: '/art/originals/wheel.webp',
    lab: null,
    path: '/wheel',
    title: 'Wheel',
  },
  {
    id: 'classic',
    image: '/art/originals/classic.webp',
    lab: null,
    path: '/classic',
    title: 'Classic',
  },
  {
    id: 'baccarat',
    image: '/art/originals/baccarat.webp',
    lab: null,
    path: '/baccarat',
    title: 'Baccarat',
  },
]
