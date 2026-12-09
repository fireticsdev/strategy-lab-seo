// Shapes of the analysis visuals (components/RaceBars, components/StepRail).

/** A row of a live leaderboard: a version of a game or a betting system. */
export interface RaceItem {
  badge?: string
  cover?: string
  id: string
  label: string
  note?: string
  own?: boolean
  /** Sessions done of planned, 0..1. */
  progress: number
  sublabel?: string
  value: number
}

/** A stage of the analysis; the detail line carries its real live number. */
export interface RailStep {
  detail?: string
  key: string
  state: 'active' | 'done' | 'todo'
  title: string
}

/** What a round shows in the game: a crash point, a dice roll, a pocket, or a Plinko or slot payout. */
export interface RoundView {
  hit: boolean
  /** 'number' for a dice roll or a pocket; 'multiplier' for a crash point or a payout. */
  kind: 'multiplier' | 'number'
  tone?: 'black' | 'red' | 'zero'
  value: number
}

const RED = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]
const BLACK = Array.from({ length: 36 }, (_, index) => index + 1).filter((value) => !RED.includes(value))
const LAYOUT: Record<'dozen' | 'red' | 'straight', number[]> = {
  dozen: [...Array.from({ length: 36 }, (_, index) => index + 1), 0],
  red: [...RED, ...BLACK, 0],
  straight: [17, ...Array.from({ length: 36 }, (_, index) => index + 1).filter((value) => value !== 17), 0],
}

/**
 * Every value comes from the round's own draw: a crash-type round reaches RTP ÷ draw (so it meets ×M exactly
 * when draw < RTP ÷ M, the simulated rule), a dice roll is draw × 100, a roulette pocket is pocket number
 * floor(draw × 37) of the bet's layout, with the winning pockets first.
 */
export function getRoundView(
  kind: 'dice' | 'multiplier' | 'plinko' | 'roulette' | 'slot' | 'steps',
  round: { draw: number; payout: number },
  rtp: number,
  bet: 'dozen' | 'red' | 'straight' = 'red',
): RoundView {
  const hit = round.payout > 1
  switch (kind) {
    case 'dice':
      return { hit, kind: 'number', value: round.draw * 100 }
    case 'plinko':
    case 'slot':
      return { hit, kind: 'multiplier', value: round.payout }
    case 'roulette': {
      const pocket = LAYOUT[bet][Math.min(36, Math.floor(round.draw * 37))] ?? 0
      return { hit, kind: 'number', tone: getPocketTone(pocket), value: pocket }
    }
    default:
      return {
        hit,
        kind: 'multiplier',
        value: Math.min(1000, Math.max(1, Math.floor((rtp / Math.max(round.draw, 1e-6)) * 100) / 100)),
      }
  }
}

function getPocketTone(pocket: number): 'black' | 'red' | 'zero' {
  if (pocket === 0) {
    return 'zero'
  }
  return RED.includes(pocket) ? 'red' : 'black'
}
