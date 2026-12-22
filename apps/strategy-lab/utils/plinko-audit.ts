import { getPlinkoTable } from './sim/games'

export const PLINKO_CSV = '/research/plinko-slot-odds.csv'
export const PLINKO_EXAMPLE = '5 2 1.25 1 0.4 1 1.25 2 5'
export const PLINKO_BOARDS = ([8, 12, 16] as const).map((rows) => {
  const { probabilities } = getPlinkoTable(rows, 'medium')
  return { centre: probabilities[rows / 2] ?? 0, paths: 2 ** rows, probabilities, rows }
})

interface PaytableResult {
  loss: number
  profit: number
  rows: number
  rtp: number
  tie: number
}

/** Accept a complete left-to-right paytable. Never infer missing values or rescale the payouts. */
export function auditPlinko(input: string): null | PaytableResult {
  if (/[,;]\s*[,;]/.test(input)) {
    return null
  }
  const tokens = input.trim().split(/[\s,;]+/)
  const board = PLINKO_BOARDS.find(({ rows }) => rows + 1 === tokens.length)
  if (!board || !tokens.every((value) => /^(?:\d+(?:\.\d+)?|\.\d+)[x×]?$/i.test(value))) {
    return null
  }
  const payouts = tokens.map((value) => Number(value.replace(/[x×]$/i, '')))
  if (payouts.some((x) => !Number.isFinite(x) || x > 1000000)) {
    return null
  }
  const slots = payouts.map((payout, index) => {
    const chance = board.probabilities[index] ?? 0
    return { chance, contribution: chance * payout, payout }
  })
  const rtp = slots.reduce((total, slot) => total + slot.contribution, 0)
  const profit = slots.reduce((total, slot) => total + (slot.payout > 1 ? slot.chance : 0), 0)
  const tie = slots.reduce((total, slot) => total + (slot.payout === 1 ? slot.chance : 0), 0)
  return { loss: 1 - profit - tie, profit, rows: board.rows, rtp, tie }
}

export function renderPlinkoCsv(): string {
  return [
    'rows,slot_from_left_1_based,paths_to_slot,total_paths,probability',
    ...PLINKO_BOARDS.flatMap(({ paths, probabilities, rows }) =>
      probabilities.map((p, i) => [rows, i + 1, p * paths, paths, p].join(',')),
    ),
  ].join('\r\n')
}
