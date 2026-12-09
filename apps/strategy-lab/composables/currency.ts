// Display currency. Simulations always run in USD; this converts what is shown and typed. Detection follows
// xray-front: a manual choice is kept and wins; otherwise ask Spinarium which currency fits the visitor's country
// (country_currency/map) and, if that request is blocked, fall back to the region of the browser language.
import { CURRENCIES, type CurrencyInfo, DEFAULT_CURRENCY, REGION_CURRENCY } from '@/data/currencies'
import { formatMoney, formatSignedMoney, toNiceAmount, toRoundAmount } from '@/utils/format'

export interface Currency {
  code: Ref<string>
  detect: () => Promise<void>
  info: ComputedRef<CurrencyInfo>
  /** Format a USD amount in the display currency. */
  money: (usd: number) => string
  /** A round step for number fields, from a USD step. */
  niceStep: (usd: number) => number
  /** Multiplier from the USD bet ladder to round amounts in the display currency. */
  scale: ComputedRef<number>
  setCurrency: (code: string) => void
  signedMoney: (usd: number) => string
  symbol: ComputedRef<string>
  toLocal: (usd: number) => number
  toUsd: (local: number) => number
  /** Number-field models in the display currency over USD fields of a form. */
  useMoneyFields: <T, K extends keyof T & string>(form: Ref<T>, keys: K[]) => Record<K, number>
}

const DETECT_TIMEOUT_MS = 3000
const STORAGE_KEY = 'strategy-lab:currency'

export function useCurrency(): Currency {
  const config = useRuntimeConfig()
  const { locale } = useLocale()

  const code = useState('currency', () => DEFAULT_CURRENCY)
  const info = computed(
    () =>
      CURRENCIES.find((item) => item.code === code.value) ??
      CURRENCIES[0] ?? { code: 'USD', name: 'USD', rate: 1 },
  )
  const rate = computed(() => info.value.rate)
  const scale = computed(() => (rate.value < 2 ? 1 : toNiceAmount(rate.value)))

  const symbol = computed(() => {
    const parts = new Intl.NumberFormat(locale.value, {
      currency: code.value,
      currencyDisplay: 'narrowSymbol',
      style: 'currency',
    }).formatToParts(0)
    return parts.find((part) => part.type === 'currency')?.value ?? code.value
  })

  function toLocal(usd: number): number {
    return Math.round(usd * rate.value * 100) / 100
  }

  function toUsd(local: number): number {
    return local / rate.value
  }

  function isSupported(value: unknown): value is string {
    return typeof value === 'string' && CURRENCIES.some((item) => item.code === value)
  }

  function setCurrency(next: string): void {
    if (!isSupported(next)) {
      return
    }
    code.value = next
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Storage can be blocked; the choice then lives for this visit only.
    }
  }

  async function fromApi(): Promise<null | string> {
    try {
      const url = new URL('/country_currency/map', config.public.spinariumApiUrl)
      const response = await fetch(url, { signal: AbortSignal.timeout(DETECT_TIMEOUT_MS) })
      const data = (await response.json()) as { currency?: unknown; status?: unknown }
      return data.status === 'success' && isSupported(data.currency) ? data.currency : null
    } catch {
      return null
    }
  }

  function fromBrowser(): null | string {
    for (const language of navigator.languages ?? [navigator.language]) {
      const region = new Intl.Locale(language).maximize().region
      const currency = region ? REGION_CURRENCY[region] : undefined
      if (isSupported(currency)) {
        return currency
      }
    }
    return null
  }

  async function detect(): Promise<void> {
    let stored: null | string = null
    try {
      stored = localStorage.getItem(STORAGE_KEY)
    } catch {
      stored = null
    }
    if (isSupported(stored)) {
      code.value = stored
      return
    }
    const detected = (await fromApi()) ?? fromBrowser()
    if (detected) {
      code.value = detected
    }
  }

  return {
    code,
    detect,
    info,
    money: (usd) => formatMoney(toLocal(usd), locale.value, code.value),
    niceStep: (usd) => toNiceAmount(usd * scale.value),
    scale,
    setCurrency,
    signedMoney: (usd) => formatSignedMoney(toLocal(usd), locale.value, code.value),
    symbol,
    toLocal,
    toUsd,
    useMoneyFields: (form, keys) => {
      // A new currency turns $100 into 7903.4 ₽: snap every amount to a round local number.
      watch(
        code,
        () => {
          const values = form.value as Record<string, unknown>
          for (const key of keys) {
            const usd = Number(values[key] ?? 0)
            if (usd > 0) {
              values[key] = toUsd(toRoundAmount(toLocal(usd)))
            }
          }
        },
        { immediate: true },
      )
      return reactive(
        Object.fromEntries(
          keys.map((key) => [
            key,
            computed({
              get: () => toLocal(Number((form.value as Record<string, unknown>)[key] ?? 0)),
              set: (local: number) => {
                ;(form.value as Record<string, unknown>)[key] = toUsd(local)
              },
            }),
          ]),
        ),
      ) as unknown as Record<(typeof keys)[number], number>
    },
  }
}
