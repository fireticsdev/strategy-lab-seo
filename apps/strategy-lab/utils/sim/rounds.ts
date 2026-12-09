// Single rounds of a game model with the draw behind each one, for round-by-round displays. The draw is the
// rng() value the model consumed, so a display can show the real outcome (crash point, dice roll, pocket).
import { createGameModel, type SimTarget } from './games'
import { createRng } from './rng'

export interface DrawnRound {
  draw: number
  payout: number
}

export function drawRounds(target: SimTarget, seed: number, count: number): DrawnRound[] {
  const rng = createRng(seed)
  const model = createGameModel(target)
  let draw = 0
  const recording = (): number => {
    draw = rng()
    return draw
  }
  return Array.from({ length: count }, () => {
    const payout = model.play(recording)
    return { draw, payout }
  })
}
