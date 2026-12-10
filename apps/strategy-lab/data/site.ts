// Site map of the microsite. Pure data: imported by nuxt.config, server routes and the app.

export type CalculatorId = 'bankroll' | 'wagering'
export type GameId = 'crash' | 'dice' | 'plinko' | 'roulette'
export type LocaleCode = (typeof LOCALES)[number]
export type StrategyId =
  | 'dalembert'
  | 'fibonacci'
  | 'flat'
  | 'labouchere'
  | 'martingale'
  | 'one-three-two-six'
  | 'oscars-grind'
  | 'paroli'

export const SITE_NAME = 'ProbaFrame'
export const DEFAULT_LOCALE = 'en'

/** Same locale codes as Spinarium (xray-front apps/spinarium nuxt.config), plus Romanian from the brief. */
export const LOCALES = [
  'en',
  'ru',
  'de',
  'fr',
  'es',
  'pt',
  'it',
  'pl',
  'nl',
  'no',
  'dk',
  'se',
  'fi',
  'si',
  'sk',
  'cz',
  'hu',
  'ro',
  'hi',
  'bn',
] as const

export const LOCALE_NAMES: Record<LocaleCode, string> = {
  bn: 'বাংলা',
  cz: 'Čeština',
  de: 'Deutsch',
  dk: 'Dansk',
  en: 'English',
  es: 'Español',
  fi: 'Suomi',
  fr: 'Français',
  hi: 'हिन्दी',
  hu: 'Magyar',
  it: 'Italiano',
  nl: 'Nederlands',
  no: 'Norsk',
  pl: 'Polski',
  pt: 'Português',
  ro: 'Română',
  ru: 'Русский',
  se: 'Svenska',
  si: 'Slovenščina',
  sk: 'Slovenčina',
}

/** ISO 639-1 code for hreflang and <html lang> where the URL code differs from it (as on Spinarium). */
export const LOCALE_ISO: Partial<Record<LocaleCode, string>> = {
  cz: 'cs',
  dk: 'da',
  se: 'sv',
  si: 'sl',
}

export const GAMES: GameId[] = ['roulette', 'crash', 'dice', 'plinko']

export const STRATEGIES: StrategyId[] = [
  'martingale',
  'dalembert',
  'fibonacci',
  'paroli',
  'labouchere',
  'oscars-grind',
  'one-three-two-six',
  'flat',
]

/** Locales with a URL prefix on Spinarium (prefix_except_default there; no Romanian). */
export const SPINARIUM_LOCALES: string[] = LOCALES.filter((code) => code !== DEFAULT_LOCALE && code !== 'ro')

export function getLocaleIso(code: string): string {
  return LOCALE_ISO[code as LocaleCode] ?? code
}

/** Locale of a URL path: its first segment when that is a locale code, else the default ("/ru/mines" → "ru"). */
export function getLocaleOfPath(path: string): LocaleCode {
  const first = path.split('/').find(Boolean) ?? ''

  return (LOCALES as readonly string[]).includes(first) ? (first as LocaleCode) : DEFAULT_LOCALE
}

export function getLocalizedPath(id: string, locale: string): string {
  const path = getPagePath(id)

  if (locale === DEFAULT_LOCALE) {
    return path
  }

  return path === '/' ? `/${locale}` : `/${locale}${path}`
}

/** Page id is the path without the leading slash; the home page is "index". */
export function getPageId(path: string): string {
  const clean = path.replace(/^\/+|\/+$/g, '')
  return clean || 'index'
}

/** Page id of a URL path without its locale prefix ("/ru/aviator/predictor" → "aviator/predictor", "/ru" → "index"). */
export function getPageIdOfPath(path: string): string {
  const parts = path.split('/').filter(Boolean)

  if (parts[0] && (LOCALES as readonly string[]).includes(parts[0])) {
    parts.shift()
  }

  return getPageId(parts.join('/'))
}

export function getPagePath(id: string): string {
  return id === 'index' ? '/' : `/${id}`
}
