// The full Spinarium catalogue (public/data/catalog.json, ~9,400 games), loaded once on the client when a
// search or the games page needs it. Featured games (Spinarium Originals, PoggiPlay) are bundled and need no load.
import { type CatalogGame, type CatalogRow, FEATURED_GAMES, parseCatalogRow, toPlayGame } from '@/data/catalog'
import { getLabGame, type LabGame } from '@/data/lab'

export interface Catalog {
  /** Every game, empty until load() resolves. Not deeply reactive: the list is replaced, never edited. */
  games: Ref<CatalogGame[]>
  load: () => Promise<void>
  /** A lab page game by id or any catalogue game by alias, as a game the lab tools can play. */
  resolve: (id: string) => Promise<LabGame | undefined>
  state: Ref<CatalogState>
}

export type CatalogState = 'error' | 'idle' | 'loading' | 'ready'

let pending: null | Promise<void> = null

export function useCatalog(): Catalog {
  const games = useState<CatalogGame[]>('catalog-games', () => markRaw([]))
  const state = useState<CatalogState>('catalog-state', () => 'idle')

  async function fetchAll(): Promise<void> {
    state.value = 'loading'
    try {
      const data = await $fetch<{ games: CatalogRow[] }>('/data/catalog.json')
      games.value = markRaw(data.games.map((row) => parseCatalogRow(row)))
      state.value = 'ready'
    } catch {
      state.value = 'error'
      pending = null
    }
  }

  function load(): Promise<void> {
    if (state.value === 'ready') {
      return Promise.resolve()
    }
    pending ??= fetchAll()
    return pending
  }

  async function resolve(id: string): Promise<LabGame | undefined> {
    const featured = FEATURED_GAMES.find((game) => game.alias === id)
    if (featured) {
      return toPlayGame(featured)
    }
    const lab = getLabGame(id)
    if (lab) {
      return lab
    }
    await load()
    const game = games.value.find((item) => item.alias === id)
    return game ? toPlayGame(game) : undefined
  }

  return { games, load, resolve, state }
}
