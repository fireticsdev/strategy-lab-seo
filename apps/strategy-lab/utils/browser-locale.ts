// The site locale for a visitor's browser languages: the first one the site has, matched by its ISO 639-1 code
// (the site's codes are ISO codes; Norwegian Bokmål and Nynorsk → no).
import { type LocaleCode, LOCALES } from '../data/site'

/** The language a visitor picked in the switcher; it wins over the browser languages. */
export const LOCALE_STORAGE_KEY = 'strategy-lab-locale'

/** Keeps a language picked by hand. Storage can be blocked: the choice then holds for this visit only. */
export function storeLocale(code: string): void {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, code)
  } catch {
    // Blocked storage: nothing to keep.
  }
}

const ISO_TO_LOCALE: Record<string, LocaleCode> = {
  ...Object.fromEntries(LOCALES.map((code) => [code, code])),
  nb: 'no',
  nn: 'no',
}

/** The first supported locale among the browser languages, e.g. ['uk-UA', 'ru-RU', 'en'] → 'ru'. */
export function getBrowserLocale(languages: readonly string[]): LocaleCode | undefined {
  for (const language of languages) {
    const iso = language.toLowerCase().split('-')[0] ?? ''
    const code = Object.hasOwn(ISO_TO_LOCALE, iso) ? ISO_TO_LOCALE[iso] : undefined
    if (code) {
      return code
    }
  }
  return undefined
}
