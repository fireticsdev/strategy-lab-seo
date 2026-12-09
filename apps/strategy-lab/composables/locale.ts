// UI translations. t('English source text') is rewritten to a key at build time by _plugin/i18n-key.ts;
// the English text lives in translate/sample.json, other locales in translate/data.json.
import { sprintfTranslate } from '@/utils/format'

export interface Locale {
  availableLocale: string[]
  locale: ComputedRef<string>
  localePath: (path: string) => string
  t: (key: string, params?: TranslateParams) => string
}

type TranslateParams = (number | string)[] | Record<string, number | string>

export function useLocale(): Locale {
  const currentI18n = useI18n()
  const route = useRoute()

  const availableLocale = currentI18n.$getLocales().map((item) => item.code)
  const locale = computed(() => {
    const first = route.path.split('/').find(Boolean) ?? ''
    return availableLocale.includes(first) ? first : (currentI18n.getLocale() ?? 'en')
  })

  return {
    availableLocale,
    locale,
    localePath: (path) => (/^https?:\/\//.test(path) ? path : currentI18n.localePath(path)),
    t(key, params) {
      const translate =
        currentI18n
          .t(key)
          ?.toString()
          ?.replace(/\{'([@|])'\}/g, '$1') ?? ''

      return params ? sprintfTranslate(translate, params) : translate
    },
  }
}
