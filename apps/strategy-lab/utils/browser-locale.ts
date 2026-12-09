// The site locale for a visitor's browser languages: the first one the site has, matched by its ISO 639-1 code
// (the URL code differs for a few: cs → cz, da → dk, sv → se, sl → si; Norwegian Bokmål and Nynorsk → no).
import { LOCALE_ISO, type LocaleCode, LOCALES } from '../data/site'

/** The language a visitor picked in the switcher; it wins over the browser languages. */
export const LOCALE_STORAGE_KEY = 'strategy-lab-locale'

const ISO_TO_LOCALE: Record<string, LocaleCode> = {
  ...Object.fromEntries(LOCALES.map((code) => [code, code])),
  ...Object.fromEntries(Object.entries(LOCALE_ISO).map(([code, iso]) => [iso, code as LocaleCode])),
  nb: 'no',
  nn: 'no',
}

/** The first supported locale among the browser languages, e.g. ['uk-UA', 'ru-RU', 'en'] → 'ru'. */
export function getBrowserLocale(languages: readonly string[]): LocaleCode | undefined {
  for (const language of languages) {
    const iso = language.toLowerCase().split('-')[0] ?? ''
    // A URL code that is not an ISO code (cz, dk, se, si) must not match by accident.
    const code = Object.hasOwn(LOCALE_ISO, iso) ? undefined : ISO_TO_LOCALE[iso]
    if (code) {
      return code
    }
  }
  return undefined
}
