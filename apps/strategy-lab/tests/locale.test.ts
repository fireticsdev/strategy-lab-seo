import { describe, expect, it } from 'vitest'

import { getBrowserLocale } from '../utils/browser-locale'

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
