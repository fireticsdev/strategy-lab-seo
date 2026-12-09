// The lab game whose model is closest to a catalogue game's mechanic: the catalogue sends that game to the
// lab page with the same model (data/lab.ts).
import type { LabGameId } from '../data/lab'

export interface RoutableGame {
  category: string
  title: string
}

export function labGameFor(game: RoutableGame): LabGameId | undefined {
  const name = game.title.toLowerCase()
  const rules: [boolean, LabGameId][] = [
    [name.includes('aviator') || name.includes('aviaspin'), 'aviator'],
    [name.includes('chicken') || name.includes('tower'), 'chicken-road'],
    [name.includes('mines'), 'mines'],
    [name.includes('limbo'), 'limbo'],
    [name.includes('plinko'), 'plinko'],
    [name.includes('roulette') || game.category === 'roulette', 'roulette'],
    [name.includes('dice') || game.category === 'craps', 'dice'],
    [game.category === 'crash' || /crash|jet|rocket|space xy/.test(name), 'crash'],
  ]
  return rules.find(([match]) => match)?.[1]
}
