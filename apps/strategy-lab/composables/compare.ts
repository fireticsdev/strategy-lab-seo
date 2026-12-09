// The comparison list, like a shop's "compare" basket: games are added from any card or game sheet, the header
// shows the count, and /compare shows them side by side. Kept in localStorage between visits.
import type { CatalogGame } from '@/data/catalog'

export interface Compare {
  clear: () => void
  games: Ref<CatalogGame[]>
  has: (game: CatalogGame) => boolean
  isFull: ComputedRef<boolean>
  remove: (alias: string) => void
  restore: () => void
  /** Adds or removes the game; true when it was added. */
  toggle: (game: CatalogGame) => boolean
}

export const MAX_COMPARE = 6
const STORAGE_KEY = 'strategy-lab:compare'

export function useCompare(): Compare {
  const games = useState<CatalogGame[]>('compare-games', () => [])
  const { track } = useAnalytics()
  const isFull = computed(() => games.value.length >= MAX_COMPARE)

  function save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(games.value))
    } catch {
      // Storage can be blocked; the list then lives for this visit only.
    }
  }

  function has(game: CatalogGame): boolean {
    return games.value.some((item) => item.alias === game.alias)
  }

  function remove(alias: string): void {
    games.value = games.value.filter((item) => item.alias !== alias)
    save()
  }

  return {
    clear() {
      games.value = []
      save()
    },
    games,
    has,
    isFull,
    remove,
    restore() {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as CatalogGame[]
        games.value = Array.isArray(saved) ? saved.filter((item) => item?.alias).slice(0, MAX_COMPARE) : []
      } catch {
        games.value = []
      }
    },
    toggle(game) {
      if (has(game)) {
        remove(game.alias)
        return false
      }
      if (isFull.value) {
        return false
      }
      games.value = [...games.value, game]
      save()
      track({ count: games.value.length, event: 'platform_compare' })
      return true
    },
  }
}
