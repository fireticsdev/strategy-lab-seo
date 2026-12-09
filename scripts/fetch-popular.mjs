// What people play on Spinarium right now: players online per game, from its public games API.
// Usage: node scripts/fetch-popular.mjs
// Writes apps/strategy-lab/data/popular.json: every Spinarium Original and PoggiPlay game somebody plays, then the
// most-played games of other providers (the lab shows its own picks first and fills the list with the rest).
// Only games of the catalogue snapshot (public/data/catalog.json) are kept, as that file lists them, so a game
// opened from a "top now" tile is the same game the catalogue and the tools know.
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const API = process.env.SPINARIUM_API_URL ?? 'https://api.spinarium5.com'
const PAGE = 100
const PAUSE_MS = 120
/** Games of other providers kept after the lab's own picks. */
const OTHERS = 30
const FEATURED_PROVIDER = 'PoggiPlay'
const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'apps', 'strategy-lab')

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function get(path) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const response = await fetch(new URL(path, API), { headers: { accept: 'application/json' } })
    if (response.ok) {
      return response.json()
    }
    await sleep(1000 * attempt)
  }
  throw new Error(`GET ${path} failed`)
}

/** Same fields as parseCatalogRow (data/catalog.ts) gives, plus the players online. */
function toGame([id, title, provider, category, rtp, alias, demo, flags, icon], players) {
  return {
    alias,
    category,
    demo: demo === 1,
    icon: icon ?? '',
    id,
    isNew: flags.includes('n'),
    original: flags.includes('o'),
    players,
    popular: flags.includes('p'),
    provider,
    rtp,
    title,
  }
}

const catalog = JSON.parse(await readFile(join(root, 'public', 'data', 'catalog.json'), 'utf8'))
const rows = new Map(catalog.games.map((row) => [row[5], row]))

const online = new Map()
let offset = 0
let total = Infinity
while (offset < total) {
  const data = await get(`games?limit=${PAGE}&offset=${offset}`)
  total = data.pagination?.total ?? 0
  for (const game of data.game_list ?? []) {
    if (game.online_count > 0) {
      online.set(game.url_alias, game.online_count)
    }
  }
  offset += PAGE
  await sleep(PAUSE_MS)
}

const played = [...online]
  .filter(([alias]) => rows.has(alias))
  .map(([alias, players]) => toGame(rows.get(alias), players))
  .toSorted((left, right) => right.players - left.players || left.title.localeCompare(right.title))
const isFeatured = (game) => game.original || game.provider === FEATURED_PROVIDER
const games = [...played.filter(isFeatured), ...played.filter((game) => !isFeatured(game)).slice(0, OTHERS)]

await writeFile(
  join(root, 'data', 'popular.json'),
  `${JSON.stringify(
    {
      checked: new Date().toISOString(),
      games,
      online: { games: online.size, players: [...online.values()].reduce((sum, value) => sum + value, 0) },
      source: `${API}/games`,
    },
    null,
    2,
  )}\n`,
)
console.log(`games with players: ${online.size}, kept: ${games.length}`)
