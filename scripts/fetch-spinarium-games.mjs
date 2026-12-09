// Snapshot of the public Spinarium game catalogue for the /games page.
// Usage: node scripts/fetch-spinarium-games.mjs
// Writes apps/strategy-lab/public/data/catalog.json (loaded lazily by the catalogue) and
// apps/strategy-lab/data/catalog-meta.json (counts and date, bundled for SSR).
// The cover URL is kept so cards can switch to casino artwork later (USE_CATALOG_ART); until then
// Strategy Lab draws its own covers.
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const API = process.env.SPINARIUM_API_URL ?? 'https://api.spinarium5.com'
const CATEGORIES = ['casual', 'crash', 'instant', 'slots', 'cards', 'roulette', 'poker', 'craps', 'lottery', 'live_casino']
const PAGE = 100
const PAUSE_MS = 150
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

/** Compact row: [id, title, provider, category, rtp|null, alias, demo 0/1, flags, icon]. flags: n=new, p=popular, o=original. */
function toRow(game, category, original) {
  const flags = `${game.special_options?.is_new ? 'n' : ''}${game.special_options?.is_popular ? 'p' : ''}${original ? 'o' : ''}`
  const rtp = typeof game.rtp === 'number' && game.rtp > 0 ? game.rtp : null
  const icon = game.media?.icon ?? game.image ?? ''
  return [game.id, game.title.trim(), game.provider_title ?? game.provider, category, rtp, game.url_alias, game.has_demo ? 1 : 0, flags, icon]
}

const rows = new Map()
const providers = new Map()

const originals = await get('games/original_list')
for (const game of originals.games) {
  rows.set(game.id, toRow(game, 'original', true))
}
console.log(`original: ${originals.games.length}`)

for (const category of CATEGORIES) {
  let offset = 0
  let total = Infinity
  while (offset < total) {
    const data = await get(`games?category=${category}&limit=${PAGE}&offset=${offset}`)
    total = data.pagination?.total ?? 0
    for (const game of data.game_list ?? []) {
      if (!rows.has(game.id)) {
        rows.set(game.id, toRow(game, category, false))
      }
      providers.set(game.provider_title ?? game.provider, (providers.get(game.provider_title ?? game.provider) ?? 0) + 1)
    }
    offset += PAGE
    await sleep(PAUSE_MS)
  }
  console.log(`${category}: ${total}`)
}

const list = [...rows.values()]
const counts = Object.fromEntries(
  ['original', ...CATEGORIES].map((category) => [category, list.filter((row) => row[3] === category).length]),
)
const checked = new Date().toISOString().slice(0, 10)

await mkdir(join(root, 'public', 'data'), { recursive: true })
await writeFile(join(root, 'public', 'data', 'catalog.json'), JSON.stringify({ checked, games: list }))
await writeFile(
  join(root, 'data', 'catalog-meta.json'),
  `${JSON.stringify({ checked, counts, providers: providers.size, source: `${API}/games`, total: list.length }, null, 2)}\n`,
)
// Covers for decorative walls (hero, banners): popular games that have artwork.
const showcase = list
  .filter((row) => row[8] && row[7].includes('p') && row[3] !== 'original')
  .slice(0, 32)
  .map((row) => ({ category: row[3], icon: row[8], id: row[0], title: row[1] }))
await writeFile(join(root, 'data', 'showcase.json'), `${JSON.stringify(showcase, null, 2)}\n`)
console.log(`total: ${list.length}, providers: ${providers.size}`)
