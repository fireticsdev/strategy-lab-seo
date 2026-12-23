import { describe, expect, it } from 'vitest'

import { oddsFragment, type OddsPreset, readOddsFragment } from '../utils/odds-link'

describe('shareable calculator results', () => {
  it('restores all supported board, slot, risk, bet and trial choices without a new server URL', () => {
    function check(input: OddsPreset): void {
      const url = new URL(oddsFragment(input), `https://probaframe.com/${input.game}`)
      expect(url.pathname).toBe(`/${input.game}`)
      expect(url.search).toBe('')
      expect(readOddsFragment(input.game, url.hash)).toEqual(input)
    }
    for (const trials of [1, 10, 50, 100]) {
      for (const payout of [2, 3, 36]) {
        check({ game: 'roulette', payout, trials })
      }
      for (const rows of [8, 12, 16] as const) {
        for (const risk of ['low', 'medium', 'high'] as const) {
          for (let slot = 1; slot <= rows + 1; slot++) {
            check({ game: 'plinko', risk, rows, slot, trials })
          }
        }
      }
    }
  })

  it('ignores out-of-range inputs, mixed games and normal anchors', () => {
    for (const hash of [
      '#odds',
      '#paytable',
      '#calculator',
      '#plinko-8-high-10-1',
      '#plinko-16-low-0-50',
      '#plinko-12-none-6-10',
      '#roulette-0-1',
      '#roulette-2-17',
      '#roulette-2-10&amount=50',
    ]) {
      expect(readOddsFragment('plinko', hash)).toBeNull()
      expect(readOddsFragment('roulette', hash)).toBeNull()
    }
    expect(readOddsFragment('roulette', '#plinko-12-medium-7-10')).toBeNull()
    expect(readOddsFragment('plinko', '#roulette-2-10')).toBeNull()
  })
})
