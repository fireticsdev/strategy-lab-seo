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

/** Locales of the site: ISO 639-1 language codes, the same in the URL, in hreflang and in <html lang>. */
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
  'da',
  'sv',
  'fi',
  'sl',
  'sk',
  'cs',
  'hu',
  'ro',
  'hi',
  'bn',
] as const

export const LOCALE_NAMES: Record<LocaleCode, string> = {
  bn: 'বাংলা',
  cs: 'Čeština',
  da: 'Dansk',
  de: 'Deutsch',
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
  sk: 'Slovenčina',
  sl: 'Slovenščina',
  sv: 'Svenska',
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

/**
 * Spinarium's prefixed languages as its nuxt.config declares them (xray-front apps/spinarium): `code` is the prefix of
 * its URLs, `iso` the language where the two differ. English is its default, without a prefix. Its URLs answer 404 to
 * any other prefix (/cs/crypto-casino is 404, /cz/crypto-casino is the Czech page).
 */
const SPINARIUM_LOCALES: readonly { code: string; iso?: string }[] = [
  { code: 'bn' },
  { code: 'cz', iso: 'cs' },
  { code: 'de' },
  { code: 'dk', iso: 'da' },
  { code: 'es' },
  { code: 'fi' },
  { code: 'fr' },
  { code: 'hi' },
  { code: 'hu' },
  { code: 'it' },
  { code: 'nl' },
  { code: 'no' },
  { code: 'pl' },
  { code: 'pt' },
  { code: 'ru' },
  { code: 'se', iso: 'sv' },
  { code: 'si', iso: 'sl' },
  { code: 'sk' },
]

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

/** Open Graph locale (language_TERRITORY) of a language: its most likely region in Unicode CLDR (en → en_US). */
export function getOgLocale(code: string): string {
  const { language, region } = new Intl.Locale(code).maximize()
  return region ? `${language}_${region}` : language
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

/** Prefix of Spinarium's URLs for a language, or undefined: English, or a language Spinarium does not have. */
export function getSpinariumPrefix(language: string): string | undefined {
  return SPINARIUM_LOCALES.find(({ code, iso = code }) => iso === language)?.code
}
