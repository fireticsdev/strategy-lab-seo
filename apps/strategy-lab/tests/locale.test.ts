import { describe, expect, it } from 'vitest'

import { getLocaleOfPath, getOgLocale, getPageIdOfPath, getSpinariumPrefix, LOCALES } from '../data/site'
import { getVisitorCountry } from '../server/utils/country'
import { getLowercasePath } from '../server/utils/url'
import { getBrowserLocale } from '../utils/browser-locale'
import { isFlagOn } from '../utils/flag'

describe('getBrowserLocale', () => {
  it('takes the first language the site has', () => {
    expect(getBrowserLocale(['uk-UA', 'ru-RU', 'en'])).toBe('ru')
    expect(getBrowserLocale(['de-AT', 'en'])).toBe('de')
    expect(getBrowserLocale(['en-US'])).toBe('en')
  })

  it('uses the ISO codes of the languages, as the URLs do', () => {
    expect(getBrowserLocale(['cs-CZ'])).toBe('cs')
    expect(getBrowserLocale(['da'])).toBe('da')
    expect(getBrowserLocale(['sv-SE'])).toBe('sv')
    expect(getBrowserLocale(['sl'])).toBe('sl')
    expect(getBrowserLocale(['nb-NO'])).toBe('no')
  })

  it('does not take country codes for languages', () => {
    // "si" is Sinhala, "se" Northern Sami, "cz" and "dk" are countries: none is a language of the site.
    expect(getBrowserLocale(['si', 'se', 'cz', 'dk'])).toBeUndefined()
    expect(getBrowserLocale(['ja-JP'])).toBeUndefined()
  })
})

describe('locale codes', () => {
  it('are ISO 639-1 language codes that Intl knows', () => {
    for (const code of LOCALES) {
      expect(code).toMatch(/^[a-z]{2}$/)
      expect(new Intl.DisplayNames(['en'], { type: 'language' }).of(code)).not.toBe(code)
    }
    expect(new Intl.DisplayNames(['en'], { type: 'language' }).of('cs')).toBe('Czech')
    expect(new Intl.DisplayNames(['en'], { type: 'language' }).of('sl')).toBe('Slovenian')
  })

  it('give Open Graph locales as language_TERRITORY', () => {
    expect(getOgLocale('en')).toBe('en_US')
    expect(getOgLocale('sv')).toBe('sv_SE')
    expect(getOgLocale('cs')).toBe('cs_CZ')
    for (const code of LOCALES) {
      expect(getOgLocale(code)).toMatch(/^[a-z]{2}_[A-Z]{2}$/)
    }
  })

  it('open links to Spinarium in its page of the same language', () => {
    expect(getSpinariumPrefix('cs')).toBe('cz')
    expect(getSpinariumPrefix('sv')).toBe('se')
    expect(getSpinariumPrefix('de')).toBe('de')
    expect(getSpinariumPrefix('en')).toBeUndefined()
    expect(getSpinariumPrefix('ro')).toBeUndefined()
    // Every language of the site but Romanian is on Spinarium.
    expect(LOCALES.filter((code) => code !== 'en' && !getSpinariumPrefix(code))).toEqual(['ro'])
  })
})

describe('page of a path', () => {
  it('splits the locale prefix from the page id', () => {
    expect(getPageIdOfPath('/ru/aviator/predictor')).toBe('aviator/predictor')
    expect(getPageIdOfPath('/aviator')).toBe('aviator')
    expect(getPageIdOfPath('/ru')).toBe('index')
    expect(getPageIdOfPath('/')).toBe('index')
    expect(getLocaleOfPath('/ru/aviator')).toBe('ru')
    expect(getLocaleOfPath('/aviator')).toBe('en')
  })
})

describe('isFlagOn', () => {
  it('reads environment strings, not their truthiness', () => {
    for (const value of [true, 1, '1', 'true', 'TRUE', ' yes ', 'on']) {
      expect(isFlagOn(value)).toBe(true)
    }
    for (const value of [false, 0, '', '0', 'false', 'off', 'no', undefined, null]) {
      expect(isFlagOn(value)).toBe(false)
    }
  })
})

describe('visitor country', () => {
  it('reads the Cloudflare header and drops unknown values', () => {
    expect(getVisitorCountry('UA')).toBe('UA')
    expect(getVisitorCountry(' de ')).toBe('DE')
    expect(getVisitorCountry('XX')).toBeNull()
    expect(getVisitorCountry('T1')).toBeNull()
    expect(getVisitorCountry(undefined)).toBeNull()
  })
})

describe('getLowercasePath', () => {
  it('lowercases a page path with capitals', () => {
    expect(getLowercasePath('/AI-Predictor')).toBe('/ai-predictor')
    expect(getLowercasePath('/RU/Mines/Predictor')).toBe('/ru/mines/predictor')
  })

  it('keeps lowercase paths, files and build assets', () => {
    expect(getLowercasePath('/ai-predictor')).toBeUndefined()
    expect(getLowercasePath('/')).toBeUndefined()
    expect(getLowercasePath('/_nuxt/Bx3kQ.js')).toBeUndefined()
    expect(getLowercasePath('/art/covers/Aviaspin.webp')).toBeUndefined()
    expect(getLowercasePath('/research/Betting-Systems.json')).toBeUndefined()
  })
})
