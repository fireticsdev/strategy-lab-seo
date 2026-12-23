import { getLocaleOfPath, getPageIdOfPath } from '@/data/site'
import { type AnalyticsMode, sendAnalytics } from '@/utils/analytics-transport'

// Use the configured tag or edge integration. Send page, locale and tool identifiers only.
// Never send a visitor's financial inputs or losses. Registrations require partner confirmation.
export interface Analytics {
  track: (payload: AnalyticsEvent) => void
  /** track() at most once per visit (tab session) for this key on this page in this language: the first real use of a
   * tool. The locale is part of the key, so using the en page first does not hide the use of the same tool in ru. */
  trackOnce: (payload: AnalyticsEvent, key: string) => void
}

export type AnalyticsEvent =
  | { calculator: string; event: 'calculator_use' }
  /** The embed code of a data study chart was copied; `chart` is the game of the chart. */
  | { chart: string; event: 'research_embed_copy' }
  | { count: number; event: 'platform_compare' }
  | { event: 'age_gate_cancel' | 'age_gate_confirm' | 'age_gate_open'; page_id: string; target: string }
  | { event: 'daily_tops_open'; game: string }
  | { event: 'experiment_complete'; game: string; strategy: string; surface?: 'quick_tactic' }
  | { event: 'experiment_start'; game: string; strategy: string; surface?: 'quick_tactic' }
  | { event: 'forecast_run'; game: string }
  | { event: 'forecast_try'; game: string }
  | { event: 'game_pick'; strategy: string }
  | { event: 'game_sheet_open'; game: string }
  | { event: 'odds_csv_click'; game: 'plinko' }
  | { event: 'source_copy' }
  /** `game`: the Spinarium game the link opens (its alias). */
  | { event: 'spinarium_click'; game: string; page_id: string; target: string }
  | { event: 'strategy_pick'; game: string }
  | { event: 'tactic_sheet_open'; strategy: string }
  | { event: 'tool_select'; game: string; surface: 'home' }

const ONCE_PREFIX = 'strategy-lab-event'

let mode: AnalyticsMode = 'auto'

export function setAnalyticsMode(value: AnalyticsMode): void {
  mode = value
}

export function useAnalytics(): Analytics {
  return {
    track(payload) {
      if (import.meta.server) {
        return
      }
      push(payload)
    },
    trackOnce(payload, key) {
      if (import.meta.server) {
        return
      }
      const { locale, page_id: pageId } = getPageContext()
      const id = `${ONCE_PREFIX}:${payload.event}:${key}:${locale}:${pageId}`
      try {
        if (sessionStorage.getItem(id)) {
          return
        }
        sessionStorage.setItem(id, '1')
      } catch {
        // Storage can be blocked: the event may then repeat within the visit.
      }
      push(payload)
    },
  }
}

/** The page the event comes from, read from the address bar: some events fire outside component setup. */
function getPageContext(): { locale: string; page_id: string } {
  const path = window.location.pathname

  return { locale: getLocaleOfPath(path), page_id: getPageIdOfPath(path) }
}

function push(payload: AnalyticsEvent): void {
  sendAnalytics(window as Parameters<typeof sendAnalytics>[0], mode, { ...getPageContext(), ...payload })
}
