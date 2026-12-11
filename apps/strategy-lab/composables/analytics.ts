// GA4 events through the GTM dataLayer. Never send amounts a visitor lost or anything that
// describes their personal gambling: only which tool was used and with which preset.
// Every event carries the page id and the locale of the page it was sent from, so tool use, outbound clicks and
// registrations (utm_content = page id, utm_term = locale) line up per landing page, language and country.
import { getLocaleOfPath, getPageIdOfPath } from '@/data/site'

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
  | { event: 'daily_tops_open'; game: string }
  | { event: 'experiment_complete'; game: string; strategy: string; surface?: 'quick_tactic' }
  | { event: 'experiment_start'; game: string; strategy: string; surface?: 'quick_tactic' }
  | { event: 'forecast_run'; game: string }
  | { event: 'forecast_try'; game: string }
  | { event: 'game_pick'; strategy: string }
  | { event: 'game_sheet_open'; game: string }
  /** `game`: the Spinarium game the link opens (its alias). */
  | { event: 'spinarium_click'; game: string; page_id: string; target: string }
  | { event: 'strategy_pick'; game: string }
  | { event: 'tactic_sheet_open'; strategy: string }

const ONCE_PREFIX = 'strategy-lab-event'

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
  const target = window as unknown as { dataLayer?: unknown[] }
  target.dataLayer ??= []
  target.dataLayer.push({ ...getPageContext(), ...payload })
}
