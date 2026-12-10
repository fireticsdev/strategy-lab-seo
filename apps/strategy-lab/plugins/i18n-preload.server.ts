// nuxt-i18n-micro fetches the UI texts of the page's language before the app hydrates, so on a first visit the
// request used to start only after the scripts had run. The preload in the prerendered head lets the browser fetch
// it together with the scripts. The URL is the one the module requests: every page uses the `index` texts
// (disablePageLocales) and the build hash as `v`.
import { getI18nConfig } from '#build/i18n.strategy.mjs'

export default defineNuxtPlugin(() => {
  const { apiBaseUrl, dateBuild } = getI18nConfig() as { apiBaseUrl: string; dateBuild: number | string }
  const { locale } = useLocale()
  const base = useRuntimeConfig().app.baseURL.replace(/\/$/, '')

  useHead({
    link: [
      {
        as: 'fetch',
        crossorigin: 'anonymous',
        href: `${base}/${apiBaseUrl}/index/${locale.value}/data.json?v=${dateBuild}`,
        rel: 'preload',
      },
    ],
  })
})
