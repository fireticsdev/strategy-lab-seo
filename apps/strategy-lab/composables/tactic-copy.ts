// The essence of every betting system in words: what it gives, how to apply it in three steps, what to watch out
// for, with its icon and two tags. Shared by the strategy guide and the strategy sheet. Static t() calls so the
// build can extract them.
import type { StrategyId } from '@/data/site'

export interface TacticCopy {
  gives: string
  steps: string[]
  watch: string
}

export interface TacticCopyApi {
  copy: (tactic: StrategyId) => TacticCopy
  icon: (tactic: StrategyId) => IconName
  /** How hard the system is to follow. */
  level: (tactic: StrategyId) => string
  moves: (tactic: StrategyId) => TacticMoves
  /** When the bet grows. */
  trigger: (tactic: StrategyId) => string
}

/** What to do with the bet: at the start, after a win, after a loss. */
export interface TacticMoves {
  loss: string
  start: string
  win: string
}

export function useTacticCopy(): TacticCopyApi {
  const { t } = useLocale()

  function copy(tactic: StrategyId): TacticCopy {
    switch (tactic) {
      case 'dalembert':
        return {
          gives: t('Gentle steps: the bet moves by one unit at a time, so the swings stay small.'),
          steps: [
            t('Pick a unit, for example 1% of the budget.'),
            t('After a loss, add one unit to the bet.'),
            t('After a win, take one unit off, never below one unit.'),
          ],
          watch: t('It climbs back slowly: a win returns only one unit of the climb.'),
        }
      case 'fibonacci':
        return {
          gives: t('A softer catch-up than Martingale: the bets grow along 1, 1, 2, 3, 5, 8.'),
          steps: [
            t('Write the sequence 1, 1, 2, 3, 5, 8, 13…'),
            t('After a loss, move one step forward.'),
            t('After a win, move two steps back.'),
          ],
          watch: t('A long losing run still climbs the sequence: decide the deepest step you accept.'),
        }
      case 'flat':
        return {
          gives: t('The calmest ride: every round risks the same small amount, so the budget lasts longest.'),
          steps: [
            t('Pick a base bet, for example 1% of the budget.'),
            t('Bet exactly that amount every round.'),
            t('Stop at your goal or when the rounds you planned are played.'),
          ],
          watch: t('No catch-up after losses: the result follows the game odds round by round.'),
        }
      case 'labouchere':
        return {
          gives: t('A planned profit: clear the line 1-2-3-4 and you are up 10 units.'),
          steps: [
            t('Write a line, for example 1-2-3-4.'),
            t('Bet the first number plus the last one.'),
            t('Win: cross both out. Loss: add the bet to the end of the line.'),
          ],
          watch: t('Losses make the line longer and the bets bigger: cap the length of the line.'),
        }
      case 'martingale':
        return {
          gives: t('One win covers every loss before it and adds one unit of profit.'),
          steps: [
            t('Start with a small base bet.'),
            t('After a loss, double the bet.'),
            t('After a win, go back to the base bet.'),
          ],
          watch: t('Bets grow fast: five losses in a row ask for 32 units. Keep the base bet small.'),
        }
      case 'one-three-two-six':
        return {
          gives: t('A short plan for winning streaks: four wins in a row return 12 units.'),
          steps: [
            t('Bet 1 unit.'),
            t('After each win move to 3, then 2, then 6 units.'),
            t('After a loss or the fourth win, start again at 1 unit.'),
          ],
          watch: t('The big payoff needs four wins in a row; most runs stop earlier.'),
        }
      case 'oscars-grind':
        return {
          gives: t('Small, steady cycles: each one aims to finish exactly 1 unit up.'),
          steps: [
            t('Start a cycle with a one-unit bet.'),
            t('After a loss keep the bet; after a win add one unit.'),
            t('Never bet more than the cycle needs to reach +1, then start a new one.'),
          ],
          watch: t('A cycle can drag on through a cold run: give it a round limit.'),
        }
      case 'paroli':
        return {
          gives: t('Rides winning streaks on the money already won: your own stake stays at one unit.'),
          steps: [
            t('Start with the base bet.'),
            t('After a win, double the bet.'),
            t('After three wins in a row or any loss, go back to the base bet.'),
          ],
          watch: t('It needs streaks: in a choppy run it plays like flat betting.'),
        }
      // no default
    }
  }

  function icon(tactic: StrategyId): IconName {
    switch (tactic) {
      case 'dalembert':
        return 'scale'
      case 'fibonacci':
        return 'trending-up'
      case 'flat':
        return 'minus'
      case 'labouchere':
        return 'checks'
      case 'martingale':
        return 'x2'
      case 'one-three-two-six':
        return 'chart-bar'
      case 'oscars-grind':
        return 'target'
      case 'paroli':
        return 'flash'
      // no default
    }
  }

  function level(tactic: StrategyId): string {
    switch (tactic) {
      case 'dalembert':
      case 'flat':
      case 'martingale':
      case 'paroli':
        return t('Easy')
      case 'fibonacci':
      case 'one-three-two-six':
      case 'oscars-grind':
        return t('Medium')
      case 'labouchere':
        return t('Advanced')
      // no default
    }
  }

  function moves(tactic: StrategyId): TacticMoves {
    switch (tactic) {
      case 'dalembert':
        return {
          loss: t('Add one unit to the bet'),
          start: t('Bet 1 unit'),
          win: t('Take one unit off, not below 1'),
        }
      case 'fibonacci':
        return {
          loss: t('One step forward on the line'),
          start: t('Bet 1 unit on the line 1, 1, 2, 3, 5, 8…'),
          win: t('Two steps back on the line'),
        }
      case 'flat':
        return {
          loss: t('Keep the same bet'),
          start: t('Bet 1 unit, for example 1% of the budget'),
          win: t('Keep the same bet'),
        }
      case 'labouchere':
        return {
          loss: t('Add the bet to the end of the line'),
          start: t('Write 1-2-3-4 and bet first + last = 5'),
          win: t('Cross out both numbers'),
        }
      case 'martingale':
        return {
          loss: t('Double the bet'),
          start: t('Bet 1 unit'),
          win: t('Back to 1 unit'),
        }
      case 'one-three-two-six':
        return {
          loss: t('Back to 1 unit'),
          start: t('Bet 1 unit'),
          win: t('Next step: 3, then 2, then 6 units'),
        }
      case 'oscars-grind':
        return {
          loss: t('Keep the same bet'),
          start: t('Bet 1 unit, aim for +1 per cycle'),
          win: t('Add one unit, never past +1 for the cycle'),
        }
      case 'paroli':
        return {
          loss: t('Back to 1 unit'),
          start: t('Bet 1 unit'),
          win: t('Double the bet, up to three wins'),
        }
      // no default
    }
  }

  function trigger(tactic: StrategyId): string {
    switch (tactic) {
      case 'dalembert':
      case 'fibonacci':
      case 'labouchere':
      case 'martingale':
        return t('Raises after a loss')
      case 'flat':
        return t('Same bet every round')
      case 'one-three-two-six':
      case 'oscars-grind':
      case 'paroli':
        return t('Raises after a win')
      // no default
    }
  }

  return { copy, icon, level, moves, trigger }
}
