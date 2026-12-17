// The AI strategy picker as plain steps: every betting system × every bet of the game on LAB_SEARCH_SESSIONS
// sessions, then the three best checked again on LAB_CHECK_SESSIONS new sessions (the next seed) in the game and in
// its counterpart. The picker (components/StrategyPicker) runs the items in the search worker with a pace; the
// server runs runPicker() for the answer printed into /picker, so the page and the tool give the same three.
import type { StrategyId } from '../data/site'

import {
  ALL_TACTICS,
  getLabConfig,
  getOwnVersion,
  getPrimary,
  LAB_CHECK_SESSIONS,
  LAB_SEARCH_SESSIONS,
  LAB_SEED,
  type LabGame,
  type LabGoal,
  type LabVersion,
} from '../data/lab'
import { runSearchItem, type SearchItem, type SearchResult } from './sim/search'

export interface PickerCell {
  bustShare: number
  goalShare: number
  id: string
  tactic: StrategyId
  target: string
}

export interface PickerFinal extends PickerCell {
  /** Share in the counterpart version, when the game has one. */
  ownShare?: number
}

export interface PickerForm {
  budget: number
  goal: LabGoal
}

export const PICKER_TOP = 3

export function getPickerCellId(tactic: StrategyId, target: string): string {
  return `${tactic}|${target}`
}

/** The top three again on new sessions, in the game and in its counterpart. */
export function getPickerChecks(game: LabGame, form: PickerForm, top: PickerCell[]): SearchItem[] {
  const rtp = getPrimary(game).rtp
  const counterpart = getPickerCounterpart(game)
  return top.flatMap((cell) => [
    getPickerItem(game, form, `main:${cell.id}`, cell.tactic, cell.target, rtp, LAB_SEED + 1, LAB_CHECK_SESSIONS),
    ...(counterpart
      ? [
          getPickerItem(
            game,
            form,
            `own:${cell.id}`,
            cell.tactic,
            cell.target,
            counterpart.rtp,
            LAB_SEED + 1,
            LAB_CHECK_SESSIONS,
          ),
        ]
      : []),
  ])
}

/** The version the top three are checked in as well: the recommended original, or the other version of the game. */
export function getPickerCounterpart(game: LabGame): LabVersion | undefined {
  const primary = getPrimary(game)
  const own = getOwnVersion(game)
  if (own && own.id !== primary.id) {
    return own
  }
  return game.versions.find((version) => version.id !== primary.id)
}

export function getPickerFinals(game: LabGame, top: PickerCell[], checked: SearchResult[]): PickerFinal[] {
  const hasCounterpart = Boolean(getPickerCounterpart(game))
  const result = (id: string): SearchResult | undefined => checked.find((item) => item.id === id)

  return top
    .map((cell) => ({
      ...cell,
      bustShare: result(`main:${cell.id}`)?.bustShare ?? cell.bustShare,
      goalShare: result(`main:${cell.id}`)?.goalShare ?? cell.goalShare,
      ownShare: hasCounterpart ? result(`own:${cell.id}`)?.goalShare : undefined,
    }))
    .toSorted((left, right) => right.goalShare - left.goalShare)
}

/** Every system with every bet of the game, in the order the matrix shows them. */
export function getPickerSearch(game: LabGame, form: PickerForm): SearchItem[] {
  const rtp = getPrimary(game).rtp
  return ALL_TACTICS.flatMap((tactic) =>
    game.targets.map((target) =>
      getPickerItem(
        game,
        form,
        getPickerCellId(tactic, target.id),
        tactic,
        target.id,
        rtp,
        LAB_SEED,
        LAB_SEARCH_SESSIONS,
      ),
    ),
  )
}

export function getPickerTop(cells: PickerCell[]): PickerCell[] {
  return cells.toSorted((left, right) => right.goalShare - left.goalShare).slice(0, PICKER_TOP)
}

/** The whole pick at once, without a worker or a pace: the server's copy of what the tool shows. */
export function runPicker(game: LabGame, form: PickerForm): PickerFinal[] {
  const top = getPickerTop(getPickerSearch(game, form).map((item) => toPickerCell(runSearchItem(item))))
  return getPickerFinals(
    game,
    top,
    getPickerChecks(game, form, top).map((item) => runSearchItem(item)),
  )
}

export function toPickerCell(result: SearchResult): PickerCell {
  const [tactic, target] = result.id.split('|') as [StrategyId, string]
  return {
    bustShare: result.bustShare,
    goalShare: result.goalShare,
    id: getPickerCellId(tactic, target),
    tactic,
    target,
  }
}

function getPickerItem(
  game: LabGame,
  form: PickerForm,
  id: string,
  tactic: StrategyId,
  target: string,
  rtp: number,
  seed: number,
  sessions: number,
): SearchItem {
  return {
    config: getLabConfig(
      game,
      { budget: form.budget, game: game.id, goal: form.goal, seed, sessions, strategy: tactic, target },
      rtp,
    ),
    id,
  }
}
