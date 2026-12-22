import { describe, expect, it } from 'vitest'

import { auditPlinko, PLINKO_EXAMPLE, renderPlinkoCsv } from '../utils/plinko-audit'

describe('independent Plinko paytables', () => {
  it('checks the worked example and the effect of a change at the centre or edge', () => {
    const sample = auditPlinko(PLINKO_EXAMPLE)
    expect(sample?.rtp).toBe(252 / 256)
    expect(sample?.loss).toBe(70 / 256)
    expect(sample?.profit).toBe(74 / 256)
    expect(sample?.tie).toBe(112 / 256)
    expect(auditPlinko(PLINKO_EXAMPLE.replace('0.4', '0.3'))?.rtp).toBe(245 / 256)
    expect(auditPlinko(PLINKO_EXAMPLE.replace(/^5/, '4.9'))?.rtp).toBeCloseTo(251.9 / 256, 10)
  })

  it('keeps asymmetric payouts, losses and ties separate, including high returns', () => {
    expect(auditPlinko('256×,0,0,0,0,0,0,0,0')?.rtp).toBe(1)
    for (const count of [9, 13, 17]) {
      expect(auditPlinko(Array(count).fill('1x').join(' '))?.tie).toBe(1)
      expect(auditPlinko(Array(count).fill('2').join(';'))?.rtp).toBe(2)
      expect(auditPlinko(Array(count).fill('0').join(' '))?.loss).toBe(1)
    }
    expect(auditPlinko('1,1,1,,1,1,1,1,1,1')).toBeNull()
    for (const invalid of ['', '1 2 3', '-1', 'Infinity', '1e3', '1000001', '0/1', '$1']) {
      expect(auditPlinko(PLINKO_EXAMPLE.replace(/^5/, invalid))).toBeNull()
    }
  })

  it('exports one row per slot, with the right path counts for every board', () => {
    const data = renderPlinkoCsv()
      .split('\r\n')
      .slice(1)
      .map((line) => line.split(',').map(Number))
    expect(data).toHaveLength(39)
    for (const n of [8, 12, 16]) {
      const board = data.filter(([rows]) => rows === n)
      expect(board).toHaveLength(n + 1)
      expect(board.reduce((sum, row) => sum + (row[4] ?? 0), 0)).toBe(1)
      expect(board[0]).toEqual([n, 1, 1, 2 ** n, 1 / 2 ** n])
    }
    expect(data[15]).toEqual([12, 7, 924, 4096, 924 / 4096])
  })
})
