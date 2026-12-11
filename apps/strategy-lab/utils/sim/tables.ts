// Odds tables printed on the game pages. Every cell is a closed formula of the model, no simulation:
// - crash-type games: a round reaches ×N with chance RTP ÷ N (getCashoutChance), rounds are independent;
// - Mines: the chance to open k safe tiles in a row on 25 tiles with m mines is C(25 − m, k) ÷ C(25, k)
//   (drawProbability), and the fair payout at the game's RTP is RTP ÷ that chance.
import { drawProbability } from './draw'
import { getCashoutChance } from './games'

/** Cash-outs of the crash table: the low ones people play most, then the long shots. */
export const CASHOUT_TABLE_MULTIPLIERS = [1.1, 1.2, 1.5, 2, 3, 5, 10, 20, 50, 100] as const
/** Rounds of the streak column and of the "at least once" column. */
export const CASHOUT_STREAK = 3
export const CASHOUT_WINDOW = 10

export interface CashoutRow {
  /** Chance of one round reaching the cash-out: RTP ÷ N. */
  chance: number
  /** Chance that at least one of CASHOUT_WINDOW rounds reaches it: 1 − (1 − p)^10. */
  inWindow: number
  multiplier: number
  /** Chance that CASHOUT_STREAK rounds in a row reach it: p^3. */
  streak: number
}

export function getCashoutTable(
  rtp: number,
  multipliers: readonly number[] = CASHOUT_TABLE_MULTIPLIERS,
): CashoutRow[] {
  return multipliers.map((multiplier) => {
    const chance = getCashoutChance(multiplier, rtp)

    return {
      chance,
      inWindow: 1 - (1 - chance) ** CASHOUT_WINDOW,
      multiplier,
      streak: chance ** CASHOUT_STREAK,
    }
  })
}

export const MINES_BOARD = 25
/** Columns of the Mines table: mines on the board. */
export const MINES_TABLE_MINES = [1, 3, 5, 10, 20] as const
/** Rows of the Mines table: safe tiles opened in a row before cashing out. */
export const MINES_TABLE_TILES = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 24] as const

export interface MinesCell {
  /** Chance to open all the tiles without a mine. */
  chance: number
  /** Fair payout at the game's RTP: RTP ÷ chance. */
  payout: number
}

export interface MinesRow {
  /** One cell per entry of `mines`; undefined where the board has fewer safe tiles than the row opens. */
  cells: Array<MinesCell | undefined>
  tiles: number
}

export function getMinesTable(
  rtp: number,
  mines: readonly number[] = MINES_TABLE_MINES,
  tiles: readonly number[] = MINES_TABLE_TILES,
): MinesRow[] {
  return tiles.map((opened) => ({
    cells: mines.map((count) => {
      if (opened > MINES_BOARD - count) {
        return undefined
      }
      const chance = drawProbability(MINES_BOARD, count, opened, 0)

      return { chance, payout: rtp / chance }
    }),
    tiles: opened,
  }))
}
