export type AnalyticsMode = 'auto' | 'gtm' | ((...command: unknown[]) => void)

interface AnalyticsTarget {
  dataLayer?: unknown[]
  zaraz?: { track: (name: string, data: Record<string, unknown>) => Promise<unknown> | void }
}

/** One transport per event. The edge can inject Zaraz even when the app has no tag IDs.
 * Sending to both Zaraz and dataLayer would duplicate events with compatibility mode on. */
export async function sendAnalytics(
  target: AnalyticsTarget,
  mode: AnalyticsMode,
  data: Record<string, unknown> & { event: string },
): Promise<void> {
  const { event, ...parameters } = data
  try {
    if (typeof mode === 'function') {
      mode('event', event, parameters)
    } else if (mode === 'auto' && typeof target.zaraz?.track === 'function') {
      await target.zaraz.track(event, parameters)
    } else {
      target.dataLayer ??= []
      target.dataLayer.push(data)
    }
  } catch {
    // Blocking a tag must never interrupt navigation or a calculation.
  }
}
