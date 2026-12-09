// The strategy sheet (components/TacticSheet in the default layout): wherever a betting system is named, the
// info button next to it (components/TacticInfo) opens the essence of the system without leaving the page.
// Opened from a game (the game sheet, an AI strategy card, an analysis), it keeps that game: its main button
// plays the strategy there.
import type { StrategyId } from '@/data/site'

export interface TacticSheet {
  close: () => void
  game: Ref<null | TacticSheetGame>
  open: (tactic: StrategyId, game?: TacticSheetGame) => void
  tactic: Ref<null | StrategyId>
}

/** The game the sheet was opened from: where its "Play" button goes. */
export interface TacticSheetGame {
  path: string
  target: string
  title: string
}

export function useTacticSheet(): TacticSheet {
  const tactic = useState<null | StrategyId>('tactic-sheet', () => null)
  const game = useState<null | TacticSheetGame>('tactic-sheet-game', () => null)
  const { track } = useAnalytics()

  return {
    close() {
      tactic.value = null
      game.value = null
    },
    game,
    open(next, from) {
      game.value = from ?? null
      tactic.value = next
      track({ event: 'tactic_sheet_open', strategy: next })
    },
    tactic,
  }
}
