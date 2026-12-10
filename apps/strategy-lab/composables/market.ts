// The visitor's market (country), kept apart from the interface language. A manual choice is stored and
// wins; otherwise the region of the browser language, then the time zone, then the default for the language.
// Prerendered HTML uses the language default; the real market is applied after hydration.
import {
  DEFAULT_MARKET,
  getMarket,
  LINK_ALL_MARKETS,
  type Market,
  MARKET_SOURCES,
  MARKETS,
  type MarketSource,
  TIMEZONE_COUNTRY,
} from '@/data/markets'
import { getLocaleIso, type LocaleCode } from '@/data/site'

const STORAGE_KEY = 'strategy-lab-market'

export interface MarketState {
  canLinkGames: ComputedRef<boolean>
  country: Ref<string>
  countryName: (country: string) => string
  detect: () => void
  formatNumber: (value: number, digits?: number) => string
  formatPercent: (value: number, digits?: number) => string
  /** +1,5 / −1,5 / 0 with a real minus sign. */
  formatSigned: (value: number, digits?: number) => string
  market: ComputedRef<Market>
  numberLocale: ComputedRef<string>
  options: ComputedRef<{ label: string; value: string }[]>
  setCountry: (country: string) => void
  source: ComputedRef<MarketSource>
}

export function useMarket(): MarketState {
  const { locale } = useLocale()
  const country = useState('market-country', () => DEFAULT_MARKET[locale.value as LocaleCode] ?? 'CA')

  const market = computed(
    (): Market =>
      getMarket(country.value) ?? {
        country: country.value,
        currency: 'USD',
        locales: [],
        minAge: 18,
        source: 'spinariumTos',
        spinarium: 'review',
      },
  )
  const numberLocale = computed(() => `${getLocaleIso(locale.value)}-${country.value}`)

  function countryName(code: string): string {
    try {
      return new Intl.DisplayNames([getLocaleIso(locale.value)], { type: 'region' }).of(code) ?? code
    } catch {
      return code
    }
  }

  function fromBrowser(): null | string {
    for (const language of navigator.languages ?? [navigator.language]) {
      const region = language.split('-')[1]?.toUpperCase()
      if (region && getMarket(region)) {
        return region
      }
    }
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    return TIMEZONE_COUNTRY[zone] ?? null
  }

  function format(value: number, options: Intl.NumberFormatOptions): string {
    try {
      return new Intl.NumberFormat(numberLocale.value, options).format(value)
    } catch {
      return new Intl.NumberFormat(getLocaleIso(locale.value), options).format(value)
    }
  }

  return {
    canLinkGames: computed(() => LINK_ALL_MARKETS || market.value.spinarium === 'allowed'),
    country,
    countryName,
    detect() {
      let stored: null | string = null
      try {
        stored = localStorage.getItem(STORAGE_KEY)
      } catch {
        // Storage can be blocked; detection still works.
      }
      const next = (stored && getMarket(stored) && stored) || fromBrowser()
      if (next) {
        country.value = next
      }
    },
    formatNumber: (value, digits = 0) => format(value, { maximumFractionDigits: digits }),
    formatPercent: (value, digits = 1) => format(value, { maximumFractionDigits: digits, style: 'percent' }),
    formatSigned(value, digits = 1) {
      const text = format(Math.abs(value), { maximumFractionDigits: digits })
      if (value > 0) {
        return `+${text}`
      }
      return value < 0 ? `−${text}` : text
    },
    market,
    numberLocale,
    options: computed(() =>
      MARKETS.map((item) => ({ label: countryName(item.country), value: item.country })).sort((left, right) =>
        left.label.localeCompare(right.label, getLocaleIso(locale.value)),
      ),
    ),
    setCountry(next) {
      country.value = next
      try {
        localStorage.setItem(STORAGE_KEY, next)
      } catch {
        // Storage can be blocked; the choice lasts for this visit.
      }
    },
    source: computed(() => MARKET_SOURCES[market.value.source]),
  }
}
