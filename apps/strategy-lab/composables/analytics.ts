// GA4 events through the GTM dataLayer. Never send amounts a visitor lost or anything that
// describes their personal gambling: only which tool was used and with which preset.

export interface Analytics {
  track: (payload: AnalyticsEvent) => void
}

export type AnalyticsEvent =
  | { calculator: string; event: 'calculator_use' }
  | { count: number; event: 'platform_compare' }
  | { event: 'daily_tops_open'; game: string }
  | { event: 'experiment_complete'; game: string; strategy: string; surface?: 'quick_tactic' }
  | { event: 'experiment_start'; game: string; strategy: string; surface?: 'quick_tactic' }
  | { event: 'forecast_run'; game: string }
  | { event: 'forecast_try'; game: string }
  | { event: 'game_pick'; strategy: string }
  | { event: 'game_sheet_open'; game: string }
  | { event: 'spinarium_click'; page_id: string; target: string }
  | { event: 'strategy_pick'; game: string }
  | { event: 'tactic_sheet_open'; strategy: string }

export function useAnalytics(): Analytics {
  return {
    track(payload) {
      if (import.meta.server) {
        return
      }
      const target = window as unknown as { dataLayer?: unknown[] }
      target.dataLayer ??= []
      target.dataLayer.push(payload)
    },
  }
}
