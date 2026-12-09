// One forecast per game every FORECAST_COOLDOWN_MS, so the predictor is not asked again and again for the same
// game. The start time of the last forecast of each game is kept in localStorage between visits.
export interface ForecastCooldown {
  /** Ms left before the game can be forecast again at `now`; 0 when it can. */
  left: (game: string, now: number) => number
  mark: (game: string, now: number) => void
  restore: () => void
}

// TODO: 5 seconds for testing only; restore 5 * 60_000 (5 minutes) before release.
export const FORECAST_COOLDOWN_MS = 5_000
const STORAGE_KEY = 'strategy-lab:forecast-cooldown'

export function useForecastCooldown(): ForecastCooldown {
  const started = useState<Record<string, number>>('forecast-cooldown', () => ({}))

  return {
    left(game, now) {
      const at = started.value[game]
      return at === undefined ? 0 : Math.max(0, at + FORECAST_COOLDOWN_MS - now)
    },
    mark(game, now) {
      started.value = { ...started.value, [game]: now }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(started.value))
      } catch {
        // Storage can be blocked; the cooldown then lasts for this visit only.
      }
    },
    restore() {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, unknown>
        const now = Date.now()
        started.value = Object.fromEntries(
          Object.entries(saved).filter(
            (entry): entry is [string, number] =>
              typeof entry[1] === 'number' && entry[1] + FORECAST_COOLDOWN_MS > now && entry[1] <= now,
          ),
        )
      } catch {
        started.value = {}
      }
    },
  }
}
