// Betting strategies as small state machines. The same shapes will later be filled from a
// natural-language description (phase 2), so keep them declarative and free of game logic.
import type { StrategyId } from '../../data/site'

export interface Bettor {
  /** Bet the strategy wants for the next round, before table and balance limits. */
  nextBet: () => number
  settle: (outcome: RoundOutcome, profit: number) => void
}

export type RoundOutcome = 'loss' | 'push' | 'win'

const FIBONACCI = [1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610, 987, 1597, 2584, 4181, 6765]
const ONE_THREE_TWO_SIX = [1, 3, 2, 6]
const LABOUCHERE_LINE = [1, 2, 3, 4]
const PAROLI_STREAK = 3

export function createBettor(strategy: StrategyId, baseBet: number): Bettor {
  switch (strategy) {
    case 'dalembert':
      return createDalembert(baseBet)
    case 'fibonacci':
      return createFibonacci(baseBet)
    case 'flat':
      return { nextBet: () => baseBet, settle: () => undefined }
    case 'labouchere':
      return createLabouchere(baseBet)
    case 'martingale':
      return createMartingale(baseBet)
    case 'one-three-two-six':
      return createOneThreeTwoSix(baseBet)
    case 'oscars-grind':
      return createOscarsGrind(baseBet)
    case 'paroli':
      return createParoli(baseBet)
    // no default
  }
}

function createDalembert(baseBet: number): Bettor {
  let units = 1

  return {
    nextBet: () => units * baseBet,
    settle(outcome) {
      if (outcome === 'loss') {
        units += 1
      } else if (outcome === 'win') {
        units = Math.max(1, units - 1)
      }
    },
  }
}

function createFibonacci(baseBet: number): Bettor {
  let step = 0

  return {
    nextBet: () => (FIBONACCI[step] ?? FIBONACCI[FIBONACCI.length - 1] ?? 1) * baseBet,
    settle(outcome) {
      if (outcome === 'loss') {
        step = Math.min(step + 1, FIBONACCI.length - 1)
      } else if (outcome === 'win') {
        step = Math.max(0, step - 2)
      }
    },
  }
}

function createLabouchere(baseBet: number): Bettor {
  let line = [...LABOUCHERE_LINE]

  function currentUnits(): number {
    if (line.length === 0) {
      line = [...LABOUCHERE_LINE]
    }
    if (line.length === 1) {
      return line[0] ?? 1
    }
    return (line[0] ?? 0) + (line[line.length - 1] ?? 0)
  }

  return {
    nextBet: () => currentUnits() * baseBet,
    settle(outcome) {
      const units = currentUnits()

      if (outcome === 'win') {
        line = line.length <= 2 ? [] : line.slice(1, -1)
      } else if (outcome === 'loss') {
        line.push(units)
      }
    },
  }
}

function createMartingale(baseBet: number): Bettor {
  let bet = baseBet

  return {
    nextBet: () => bet,
    settle(outcome) {
      if (outcome === 'loss') {
        bet *= 2
      } else if (outcome === 'win') {
        bet = baseBet
      }
    },
  }
}

function createOneThreeTwoSix(baseBet: number): Bettor {
  let position = 0

  return {
    nextBet: () => (ONE_THREE_TWO_SIX[position] ?? 1) * baseBet,
    settle(outcome) {
      if (outcome === 'win') {
        position = (position + 1) % ONE_THREE_TWO_SIX.length
      } else if (outcome === 'loss') {
        position = 0
      }
    },
  }
}

/** Oscar's Grind: aim for +1 base unit per cycle, raise the bet only after a win. */
function createOscarsGrind(baseBet: number): Bettor {
  let bet = baseBet
  let cycleProfit = 0

  return {
    nextBet: () => bet,
    settle(outcome, profit) {
      cycleProfit += profit

      if (cycleProfit >= baseBet) {
        cycleProfit = 0
        bet = baseBet
        return
      }

      if (outcome === 'win') {
        bet = Math.max(baseBet, Math.min(bet + baseBet, baseBet - cycleProfit))
      }
    },
  }
}

function createParoli(baseBet: number): Bettor {
  let bet = baseBet
  let streak = 0

  return {
    nextBet: () => bet,
    settle(outcome) {
      if (outcome === 'win') {
        streak += 1
        bet *= 2
        if (streak >= PAROLI_STREAK) {
          streak = 0
          bet = baseBet
        }
      } else if (outcome === 'loss') {
        streak = 0
        bet = baseBet
      }
    },
  }
}
