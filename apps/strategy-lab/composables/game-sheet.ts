// The game sheet (components/GameSheet in the default layout): any game card opens it with the four things a
// visitor can do with a game: play it, let the AI build a strategy, test a tactic on it, compare it.
import type { CatalogGame } from '@/data/catalog'

export interface GameSheet {
  close: () => void
  game: Ref<CatalogGame | null>
  open: (game: CatalogGame) => void
}

export function useGameSheet(): GameSheet {
  const game = useState<CatalogGame | null>('game-sheet', () => null)
  const { track } = useAnalytics()

  return {
    close() {
      game.value = null
    },
    game,
    open(next) {
      game.value = next
      track({ event: 'game_sheet_open', game: next.alias })
    },
  }
}
