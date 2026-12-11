// The data study (data/research.ts): its settings, the figures of every row and the files built from them.
import { describe, expect, it } from 'vitest'

import enStudy from '../content/en/research/betting-systems.json'
import ruStudy from '../content/ru/research/betting-systems.json'
import { ALL_TACTICS } from '../data/lab'
import { SYSTEMS_STUDY } from '../data/research'
import { renderStudyCsv } from '../server/utils/research'
import { getStudyChartHeight, renderStudyChart } from '../utils/research-chart'
import { runStudy } from '../utils/sim/research'

const study = runStudy(SYSTEMS_STUDY)
const rows = study.games.flatMap((game) => game.rows.map((row) => ({ game, row })))

describe('systems study', () => {
  it('runs 10,000 sessions of all eight systems on roulette and crash', () => {
    expect(SYSTEMS_STUDY.sessions).toBe(10_000)
    expect([...SYSTEMS_STUDY.strategies].sort()).toEqual([...ALL_TACTICS].sort())
    expect(study.games.map((game) => game.id)).toEqual(['roulette', 'crash'])
    expect(study.games[0]?.rtp).toBeCloseTo(36 / 37, 6)
    expect(study.games[1]?.rtp).toBeCloseTo(0.99, 6)
    for (const game of study.games) {
      expect(game.rows).toHaveLength(ALL_TACTICS.length)
    }
  })

  it('splits every system into goal, bust and round limit, with the share inside its interval', () => {
    for (const { row } of rows) {
      expect(row.goal + row.bust + row.out).toBeCloseTo(1, 9)
      expect(row.goalLow).toBeLessThanOrEqual(row.goal)
      expect(row.goalHigh).toBeGreaterThanOrEqual(row.goal)
      expect(row.maxBet).toBeGreaterThanOrEqual(SYSTEMS_STUDY.baseBet)
    }
  })

  it('lists the systems by the share that reached the goal', () => {
    for (const game of study.games) {
      const shares = game.rows.map((row) => row.goal)
      expect(shares).toEqual(shares.toSorted((left, right) => right - left))
    }
  })

  it('keeps every system close to the house edge: no system ends ahead on average', () => {
    // A session ends between −$100 and a little over +$50, so its standard deviation stays under $80 and the mean of
    // 10,000 sessions is within $3.2 (4 standard errors) of the expected value.
    const tolerance = (4 * 80) / Math.sqrt(SYSTEMS_STUDY.sessions)
    for (const { game, row } of rows) {
      const edge = (1 - game.rtp) * 100
      expect(row.meanProfit).toBeLessThan(0)
      expect(Math.abs(row.meanProfit - row.expectedProfit)).toBeLessThan(tolerance)
      // expectedProfit is rounded to cents.
      expect(row.expectedProfit).toBeCloseTo((-edge / 100) * row.meanWagered, 2)
      expect(Math.abs(row.lossPer100 - edge)).toBeLessThan(0.5)
    }
  })

  it('repeats to the cent with the same settings', () => {
    const small = { ...SYSTEMS_STUDY, sessions: 400 }
    expect(runStudy(small)).toEqual(runStudy(small))
  })

  it('builds a CSV line per game and system and a chart bar per system', () => {
    const lines = renderStudyCsv().trim().split('\n')
    expect(lines).toHaveLength(1 + study.games.length * ALL_TACTICS.length)
    expect(lines[0]?.startsWith('game,rtp,system,sessions,reached_goal')).toBe(true)

    const game = study.games[0]
    if (!game) {
      throw new Error('no game')
    }
    const svg = renderStudyChart(game, {
      bust: 'Lost',
      goal: 'Goal',
      out: 'Short',
      source: 'Source',
      strategy: (id) => `<${id}>`,
      subtitle: 'Sub & title',
      title: 'Title',
      value: (share) => `${Math.round(share * 100)}%`,
    })
    expect(svg.startsWith('<svg')).toBe(true)
    expect(svg).toContain(`height="${getStudyChartHeight(ALL_TACTICS.length)}"`)
    expect(svg).toContain('&lt;martingale&gt;')
    expect(svg).toContain('Sub &amp; title')
    expect(svg).not.toContain('<martingale>')
  })

  it('names the seed, the sessions and the settings in the page text', () => {
    const en = JSON.stringify(enStudy)
    const ru = JSON.stringify(ruStudy)
    expect(en).toContain(String(SYSTEMS_STUDY.seed))
    expect(en).toContain('10,000 sessions')
    expect(en).toContain(`${SYSTEMS_STUDY.maxRounds} rounds`)
    expect(ru).toContain(String(SYSTEMS_STUDY.seed))
    expect(ru).toContain('10 000 сессий')
  })
})
