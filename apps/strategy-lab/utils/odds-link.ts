import type { PlinkoRisk, PlinkoRows } from './sim/games'

export type OddsPreset =
  | { game: 'plinko'; risk: PlinkoRisk; rows: PlinkoRows; slot: number; trials: number }
  | { game: 'roulette'; payout: number; trials: number }

/** One-based slot numbers, as shown on the board. Only predefined controls enter the fragment. */
export function oddsFragment(input: OddsPreset): string {
  return input.game === 'plinko'
    ? `#plinko-${input.rows}-${input.risk}-${input.slot}-${input.trials}`
    : `#roulette-${input.payout}-${input.trials}`
}

export function readOddsFragment(game: string, hash: string): null | OddsPreset {
  if (game === 'roulette') {
    const wheel = /^#roulette-(2|3|36)-(1|10|50|100)$/.exec(hash)
    return wheel ? { game, payout: Number(wheel[1]), trials: Number(wheel[2]) } : null
  }
  if (game === 'plinko') {
    const board = /^#plinko-(8|12|16)-(low|medium|high)-([1-9]|1[0-7])-(1|10|50|100)$/.exec(hash)
    if (!board) {
      return null
    }
    const rows = Number(board[1]) as PlinkoRows
    const slot = Number(board[3])
    if (slot <= rows + 1) {
      return { game, risk: board[2] as PlinkoRisk, rows, slot, trials: Number(board[4]) }
    }
  }
  return null
}
