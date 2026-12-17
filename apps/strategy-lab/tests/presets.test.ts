import { describe, expect, it } from 'vitest'

import { getPlinkoTable } from '../utils/sim/games'
import { plinkoSlot } from '../utils/slot-odds'
import { toolOptions } from '../utils/tool-options'

describe('browser presets', () => {
  it('reads old links and prioritises the latest fragment over the query', () => {
    const query = { game: 'dice', run: '1', sort: ['a', 'b'] }
    expect(toolOptions({ hash: '', query }).get('game')).toBe('dice')
    const options = toolOptions({ hash: '#game=plinko&tactic=flat', query })
    expect([...options.entries()]).toEqual([
      ['game', 'plinko'],
      ['tactic', 'flat'],
      ['run', '1'],
    ])
  })
})

describe('Plinko slot selection', () => {
  it('counts every path exactly once for all rows and risks', () => {
    for (const rows of [8, 12, 16] as const) {
      for (const risk of ['low', 'medium', 'high'] as const) {
        const table = getPlinkoTable(rows, risk, 0.97)
        const slots = table.probabilities.map((_, i) => plinkoSlot(table, i))
        expect(slots.reduce((count, slot) => count + slot.paths, 0)).toBe(2 ** rows)
        expect(slots.every(({ paths }) => Number.isInteger(paths))).toBe(true)
        expect(slots).toEqual(slots.toReversed())
        expect(slots[0]?.paths).toBe(1)
        expect(slots[rows / 2]?.paths).toBe({ 8: 70, 12: 924, 16: 12870 }[rows])
        expect(() => plinkoSlot(table, rows + 1)).toThrow(RangeError)
      }
    }
  })
})
