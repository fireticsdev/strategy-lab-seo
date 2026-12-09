// Visible names of games, strategies and calculators. Static t() calls so the build can extract them.
import type { CalculatorId, GameId, StrategyId } from '@/data/site'
import type { GameTarget } from '@/utils/sim/games'

import { formatNumber, formatPercent } from '@/utils/format'

export interface Labels {
  calculator: (id: CalculatorId) => string
  game: (id: GameId) => string
  gameIcon: (id: GameId) => IconName
  /** What the game is about, in one short line. */
  mechanic: (id: GameId) => string
  /** The betting rule in plain words. */
  rule: (id: StrategyId) => string
  strategy: (id: StrategyId) => string
  strategyShort: (id: StrategyId) => string
  target: (target: GameTarget) => string
}

export function useLabels(): Labels {
  const { locale, t } = useLocale()

  return {
    calculator(id) {
      switch (id) {
        case 'bankroll':
          return t('How long will my bankroll last')
        case 'wagering':
          return t('Bonus wagering calculator')
        // no default
      }
    },
    game(id) {
      switch (id) {
        case 'crash':
          return t('Crash')
        case 'dice':
          return t('Dice')
        case 'plinko':
          return t('Plinko')
        case 'roulette':
          return t('Roulette')
        // no default
      }
    },
    gameIcon(id) {
      switch (id) {
        case 'crash':
          return 'trending-up'
        case 'dice':
          return 'dice'
        case 'plinko':
          return 'plinko'
        case 'roulette':
          return 'random'
        // no default
      }
    },
    mechanic(id) {
      switch (id) {
        case 'crash':
          return t('Cash out before the crash')
        case 'dice':
          return t('Roll under a number')
        case 'plinko':
          return t('A ball falls into a slot')
        case 'roulette':
          return t('Bet on red, 37 pockets')
        // no default
      }
    },
    rule(id) {
      switch (id) {
        case 'dalembert':
          return t('Lost: add one chip to the bet. Won: take one away.')
        case 'fibonacci':
          return t('Bets follow 1, 1, 2, 3, 5, 8… One step up after a loss, two back after a win.')
        case 'flat':
          return t('The same bet every round.')
        case 'labouchere':
          return t('Write 1-2-3-4 and bet first plus last. Win: cross both out. Loss: add the bet to the end.')
        case 'martingale':
          return t('Lost: double the bet. Won: back to the first bet.')
        case 'one-three-two-six':
          return t('After wins in a row bet 1, 3, 2, then 6 units. Any loss starts over.')
        case 'oscars-grind':
          return t('Raise the bet by one unit after a win, keep it after a loss, stop each cycle at +1 unit.')
        case 'paroli':
          return t('Won: double the bet. After three wins in a row or any loss, start over.')
        // no default
      }
    },
    strategy(id) {
      switch (id) {
        case 'dalembert':
          return t("D'Alembert")
        case 'fibonacci':
          return t('Fibonacci')
        case 'flat':
          return t('Flat betting')
        case 'labouchere':
          return t('Labouchère')
        case 'martingale':
          return t('Martingale')
        case 'one-three-two-six':
          return t('1-3-2-6')
        case 'oscars-grind':
          return t("Oscar's Grind")
        case 'paroli':
          return t('Paroli')
        // no default
      }
    },
    strategyShort(id) {
      switch (id) {
        case 'dalembert':
          return t('+1 unit after a loss, −1 after a win')
        case 'fibonacci':
          return t('Next Fibonacci step after a loss, two back after a win')
        case 'flat':
          return t('The same bet every round')
        case 'labouchere':
          return t('Cancel a number line: bet first + last')
        case 'martingale':
          return t('Double after every loss')
        case 'one-three-two-six':
          return t('1, 3, 2, 6 units on a winning streak')
        case 'oscars-grind':
          return t('Grind +1 unit per cycle, raise only after wins')
        case 'paroli':
          return t('Double after a win, reset after 3 wins')
        // no default
      }
    },
    target(target) {
      switch (target.game) {
        case 'crash':
          return t('Cash out at %s×', [formatNumber(target.cashout, locale.value, 2)])
        case 'dice':
          return t('%s win chance', [formatPercent(target.chance / 100, locale.value, 1)])
        case 'plinko':
          return t('%(rows)s rows, %(risk)s risk', {
            risk: { high: t('high'), low: t('low'), medium: t('medium') }[target.risk],
            rows: target.rows,
          })
        case 'roulette':
          return { dozen: t('Dozen (×3)'), red: t('Red (×2)'), straight: t('Single number (×36)') }[target.bet]
        // no default
      }
    },
  }
}
