import { describe, expect, it } from 'vitest'

import { getLocaleOfPath, getPageIdOfPath } from '../data/site'
import { getBrowserLocale } from '../utils/browser-locale'
import { isFlagOn } from '../utils/flag'

describe('getBrowserLocale', () => {
  it('takes the first language the site has', () => {
    expect(getBrowserLocale(['uk-UA', 'ru-RU', 'en'])).toBe('ru')
    expect(getBrowserLocale(['de-AT', 'en'])).toBe('de')
    expect(getBrowserLocale(['en-US'])).toBe('en')
  })

  it('maps ISO codes to the URL codes of the site', () => {
    expect(getBrowserLocale(['cs-CZ'])).toBe('cz')
    expect(getBrowserLocale(['da'])).toBe('dk')
    expect(getBrowserLocale(['sv-SE'])).toBe('se')
    expect(getBrowserLocale(['sl'])).toBe('si')
    expect(getBrowserLocale(['nb-NO'])).toBe('no')
  })

  it('does not read a URL code as a language', () => {
    // "si" is Sinhala and "se" Northern Sami, not Slovenian and Swedish.
    expect(getBrowserLocale(['si', 'se'])).toBeUndefined()
    expect(getBrowserLocale(['ja-JP'])).toBeUndefined()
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
