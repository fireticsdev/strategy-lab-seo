import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { SYSTEMS_STUDY } from '../data/research'

const csv = readFileSync(new URL('../public/research/roulette-check.csv', import.meta.url), 'utf8')
const rows = csv
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => {
    const [system, cap, goal, bust, unfinished, net, wagered] = line.split(',')
    return {
      bust: Number(bust),
      cap: Number(cap),
      goal: Number(goal),
      net: Number(net),
      system,
      unfinished: Number(unfinished),
      wagered: Number(wagered),
    }
  })

describe('finite-horizon roulette data', () => {
  it('matches the study conditions and the loss per dollar at all 400 limits', () => {
    expect(SYSTEMS_STUDY).toMatchObject({ bankroll: 100, baseBet: 1, goal: 50, maxRounds: 200 })
    expect(SYSTEMS_STUDY.games[0]).toMatchObject({ maxBet: 500, target: { bet: 'red', game: 'roulette' } })
    expect(rows).toHaveLength(400)
    for (const system of ['Flat', 'Martingale']) {
      const group = rows.filter((row) => row.system === system)
      expect(group).toHaveLength(200)
      for (const [index, row] of group.entries()) {
        expect(row.cap).toBe(index + 1)
        expect(row.goal + row.bust + row.unfinished).toBeCloseTo(1, 9)
        expect(row.net).toBeCloseTo(-row.wagered / 37, 8)
        expect(row.goal).toBeGreaterThanOrEqual(group[index - 1]?.goal ?? 0)
        expect(row.bust).toBeGreaterThanOrEqual(group[index - 1]?.bust ?? 0)
      }
    }
  })

  it('checks the first possible stops, crossover and mean losses', () => {
    const martingale = rows.filter((row) => row.system === 'Martingale')
    expect(martingale[5]?.bust).toBe(0)
    expect(martingale[6]?.bust).toBeCloseTo((19 / 37) ** 7, 12)
    expect(martingale[49]?.goal).toBeCloseTo((18 / 37) ** 50, 22)
    expect(martingale.find((row) => row.goal > row.bust)?.cap).toBe(102)
    expect(martingale[199]?.net).toBeCloseTo(-8.71, 2)
    expect(rows.find((row) => row.system === 'Flat' && row.cap === 200)?.net).toBeCloseTo(-5.41, 2)
  })
})
