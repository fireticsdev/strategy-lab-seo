// Visible names of the analysis inputs. Static t() calls so the build can extract them.
import {
  getGoalShareOfBudget,
  getPrimary,
  getTargetChance,
  getTargetMultiplier,
  type LabGame,
  type LabGoal,
  type LabTarget,
  type LabVersion,
} from '@/data/lab'

export interface LabLabels {
  goal: (goal: LabGoal) => string
  /** The goal with the amount in the visitor's currency, e.g. "+$50". */
  goalAmount: (goal: LabGoal, budget: number) => string
  /** Headline of a share of sessions that met the goal. */
  goalShare: (goal: LabGoal, budget: number) => string
  /** How the lab plays the game, in one short line. */
  model: (game: LabGame) => string
  /** Who makes a version of a game: the provider, or "Recommended" for the recommended version. */
  provider: (version: Pick<LabVersion, 'own' | 'provider'>) => string
  target: (game: LabGame, target: LabTarget) => string
  /** One line on what the target means: the payout and the chance per round. */
  targetDetail: (game: LabGame, target: LabTarget) => string
}

export function useLabLabels(): LabLabels {
  const { t } = useLocale()
  const { money } = useCurrency()
  const { formatNumber, formatPercent } = useMarket()

  function goalAmount(goal: LabGoal, budget: number): string {
    return goal === 'long' ? t('end ahead') : `+${money(budget * getGoalShareOfBudget(goal))}`
  }

  return {
    goal(goal) {
      switch (goal) {
        case 'double':
          return t('Double it')
        case 'half':
          return t('+50%')
        case 'long':
          return t('Play longer')
        // no default
      }
    },
    goalAmount,
    goalShare(goal, budget) {
      return goal === 'long'
        ? t('sessions ended ahead after 200 rounds')
        : t('sessions reached %s', [goalAmount(goal, budget)])
    },
    model(game) {
      const rtp = formatPercent(getPrimary(game).rtp, 1)
      if (game.model === 'slot') {
        return {
          high: t('Slot model, high volatility · RTP %s', [rtp]),
          low: t('Slot model, low volatility · RTP %s', [rtp]),
          medium: t('Slot model, medium volatility · RTP %s', [rtp]),
        }[game.volatility ?? 'medium']
      }
      if (game.model === 'odds') {
        return t('Fixed-odds bet · RTP %s', [rtp])
      }
      return t('%s model · RTP %s', [game.mechanic ?? game.title, rtp])
    },
    provider(version) {
      return version.own ? t('Recommended') : version.provider
    },
    target(game, target) {
      if (game.model === 'slot') {
        return t('Spin')
      }
      if (target.mines) {
        return t('%s mines · %s tiles', [target.mines.mines, target.mines.tiles])
      }
      if (target.plinko) {
        return { high: t('High risk'), low: t('Low risk'), medium: t('Medium risk') }[target.plinko]
      }
      if (target.roulette) {
        return { dozen: t('Dozen ×3'), red: t('Red ×2'), straight: t('Number ×36') }[target.roulette]
      }
      return `×${formatNumber(getTargetMultiplier(game, target), 2)}`
    },
    targetDetail(game, target) {
      if (game.model === 'slot') {
        const rtp = getPrimary(game).rtp
        return t('A spin pays up to ×%s; %s of spins return more than the bet (slot model at RTP %s).', [
          formatNumber(getTargetMultiplier(game, target), 0),
          formatPercent(getTargetChance(game, target, rtp), 1),
          formatPercent(rtp, 1),
        ])
      }
      if (target.plinko) {
        return t('12 rows; the ball picks a slot, the slot sets the payout.')
      }
      const rtp = getPrimary(game).rtp
      return t('Pays ×%s; one round gets there with chance %s (RTP %s ÷ ×%s).', [
        formatNumber(getTargetMultiplier(game, target), 2),
        formatPercent(getTargetChance(game, target, rtp), 1),
        formatPercent(rtp, 1),
        formatNumber(getTargetMultiplier(game, target), 2),
      ])
    },
  }
}
