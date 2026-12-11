// Markets are countries, not languages: one interface language serves several markets with their own
// rules (es → Spain, Mexico, Argentina…). Everything a market changes lives here so it can be edited
// without touching components. Country names come from Intl.DisplayNames, so they are already in the
// visitor's language.
import type { LocaleCode } from './site'

export interface Market {
  /** ISO 3166-1 alpha-2. */
  country: string
  currency: string
  /** Interface languages commonly used in the market, first is the default. */
  locales: LocaleCode[]
  minAge: number
  /** Why the status is what it is. */
  source: keyof typeof MARKET_SOURCES
  spinarium: MarketStatus
}

export interface MarketSource {
  checked: string
  href: string
  title: string
}

/**
 * - allowed: the operator's published terms do not exclude the country.
 * - restricted: the country is on the operator's list of restricted countries.
 * - review: needs a legal check before any game link (national law).
 * Local licensing is not checked by this file; flip a market to `review` when legal says so.
 * While LINK_ALL_MARKETS is on, the status does not hide game links; it is kept for the legal review.
 */
export type MarketStatus = 'allowed' | 'restricted' | 'review'

/**
 * Owner's decision (2026-12-10): game links are shown in every market, and the operator applies its own
 * country restrictions on its side. Set to false to hide links again outside `allowed` markets.
 */
export const LINK_ALL_MARKETS = true

export const MARKET_SOURCES = {
  bangladesh: {
    checked: '2026-12-09',
    href: 'https://bdlaws.minlaw.gov.bd/act-1727.html?lang=en',
    title: 'Gambling Prevention Act, 2026 (Bangladesh)',
  },
  india: {
    checked: '2026-12-09',
    href: 'https://egazette.gov.in/WriteReadData/2025/265615.pdf',
    title: 'Promotion and Regulation of Online Gaming Act, 2025 (India, No. 32 of 2025)',
  },
  spinariumTos: {
    checked: '2026-12-09',
    href: 'https://spinarium5.com/policy/tos',
    title: 'Spinarium · Terms of Service, 4.1.3',
  },
} satisfies Record<string, MarketSource>

function market(
  country: string,
  currency: string,
  locales: LocaleCode[],
  spinarium: MarketStatus = 'allowed',
  options: Partial<Pick<Market, 'minAge' | 'source'>> = {},
): Market {
  return { country, currency, locales, minAge: 18, source: 'spinariumTos', spinarium, ...options }
}

export const MARKETS: Market[] = [
  // Restricted by Spinarium Terms of Service, 4.1.3.
  market('GB', 'GBP', ['en'], 'restricted'),
  market('US', 'USD', ['en', 'es'], 'restricted', { minAge: 21 }),
  market('AU', 'AUD', ['en'], 'restricted'),
  market('AT', 'EUR', ['de'], 'restricted'),
  market('DE', 'EUR', ['de'], 'restricted'),
  market('FR', 'EUR', ['fr'], 'restricted'),
  market('NL', 'EUR', ['nl'], 'restricted'),
  market('ES', 'EUR', ['es'], 'restricted'),
  market('HU', 'HUF', ['hu'], 'restricted'),
  market('CZ', 'CZK', ['cs'], 'restricted'),
  market('SE', 'SEK', ['sv'], 'restricted'),
  // National law needs a legal check first.
  market('IN', 'INR', ['hi', 'en', 'bn'], 'review', { source: 'india' }),
  market('BD', 'BDT', ['bn', 'en'], 'review', { source: 'bangladesh' }),
  // Not on the operator's restricted list.
  market('CA', 'CAD', ['en', 'fr'], 'allowed', { minAge: 19 }),
  market('IE', 'EUR', ['en']),
  market('NZ', 'NZD', ['en']),
  market('NG', 'NGN', ['en']),
  market('PH', 'PHP', ['en'], 'allowed', { minAge: 21 }),
  market('MX', 'MXN', ['es']),
  market('AR', 'ARS', ['es']),
  market('CL', 'CLP', ['es']),
  market('CO', 'COP', ['es']),
  market('PE', 'PEN', ['es']),
  market('BR', 'BRL', ['pt']),
  market('PT', 'EUR', ['pt']),
  market('CH', 'CHF', ['de', 'fr', 'it']),
  market('BE', 'EUR', ['nl', 'fr'], 'allowed', { minAge: 21 }),
  market('IT', 'EUR', ['it']),
  market('PL', 'PLN', ['pl']),
  market('RO', 'RON', ['ro']),
  market('DK', 'DKK', ['da']),
  market('NO', 'NOK', ['no']),
  market('FI', 'EUR', ['fi']),
  market('SI', 'EUR', ['sl']),
  market('SK', 'EUR', ['sk']),
  market('UA', 'UAH', ['ru', 'en'], 'allowed', { minAge: 21 }),
  market('KZ', 'KZT', ['ru'], 'allowed', { minAge: 21 }),
  market('UZ', 'UZS', ['ru']),
  market('RU', 'RUB', ['ru']),
]

/** Default market per interface language when the visitor's country is unknown. */
export const DEFAULT_MARKET: Record<LocaleCode, string> = {
  bn: 'BD',
  cs: 'CZ',
  da: 'DK',
  de: 'CH',
  en: 'CA',
  es: 'MX',
  fi: 'FI',
  fr: 'CA',
  hi: 'IN',
  hu: 'HU',
  it: 'IT',
  nl: 'BE',
  no: 'NO',
  pl: 'PL',
  pt: 'BR',
  ro: 'RO',
  ru: 'KZ',
  sk: 'SK',
  sl: 'SI',
  sv: 'SE',
}

/** Time zones of the markets above, used when the browser language has no region. */
export const TIMEZONE_COUNTRY: Record<string, string> = {
  'America/Argentina/Buenos_Aires': 'AR',
  'America/Bogota': 'CO',
  'America/Lima': 'PE',
  'America/Mexico_City': 'MX',
  'America/Santiago': 'CL',
  'America/Sao_Paulo': 'BR',
  'America/Toronto': 'CA',
  'America/Vancouver': 'CA',
  'Asia/Almaty': 'KZ',
  'Asia/Calcutta': 'IN',
  'Asia/Dhaka': 'BD',
  'Asia/Kolkata': 'IN',
  'Asia/Manila': 'PH',
  'Asia/Tashkent': 'UZ',
  'Europe/Amsterdam': 'NL',
  'Europe/Berlin': 'DE',
  'Europe/Bratislava': 'SK',
  'Europe/Brussels': 'BE',
  'Europe/Bucharest': 'RO',
  'Europe/Budapest': 'HU',
  'Europe/Copenhagen': 'DK',
  'Europe/Dublin': 'IE',
  'Europe/Helsinki': 'FI',
  'Europe/Kiev': 'UA',
  'Europe/Kyiv': 'UA',
  'Europe/Lisbon': 'PT',
  'Europe/Ljubljana': 'SI',
  'Europe/London': 'GB',
  'Europe/Madrid': 'ES',
  'Europe/Moscow': 'RU',
  'Europe/Oslo': 'NO',
  'Europe/Paris': 'FR',
  'Europe/Prague': 'CZ',
  'Europe/Rome': 'IT',
  'Europe/Stockholm': 'SE',
  'Europe/Vienna': 'AT',
  'Europe/Warsaw': 'PL',
  'Europe/Zurich': 'CH',
  'Pacific/Auckland': 'NZ',
}

export const getMarket = (country: string): Market | undefined => MARKETS.find((item) => item.country === country)
