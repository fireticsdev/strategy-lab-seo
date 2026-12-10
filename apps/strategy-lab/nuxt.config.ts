import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { i18nBundleModule } from './_plugin/i18n-bundle'
import { i18nKey } from './_plugin/i18n-key'
import { plural } from './_plugin/i18n-plural'
import { i18nTranslate } from './_plugin/i18n-translate'
import { getContentIndex } from './data/content-index'
import { LAB_PAGE_IDS } from './data/lab'
import { DEFAULT_LOCALE, getLocaleIso, getLocalizedPath, LOCALE_NAMES, LOCALES } from './data/site'

const currentDir = dirname(fileURLToPath(import.meta.url))
const siteUrl = (process.env.NUXT_PUBLIC_SITE_URL ?? 'http://localhost:3001').replace(/\/$/, '')

const contentIndex = Object.fromEntries(
  Object.entries(getContentIndex(join(currentDir, 'content'))).filter(([id]) => LAB_PAGE_IDS.includes(id)),
)
// Every page that has English content is built in every locale. Locales without their own content file show the
// English SEO text with a translated UI and are noindex (see composables/seo.ts); only real translations go to
// the sitemap and hreflang.
const prerenderRoutes = Object.entries(contentIndex)
  .filter(([, locales]) => locales.includes(DEFAULT_LOCALE))
  .flatMap(([id]) => LOCALES.map((locale) => getLocalizedPath(id, locale)))
const prerenderSet = new Set(prerenderRoutes)

/** i18n-micro adds every locale variant of a prerendered route; keep only pages that exist. */
function isMissingLocalizedPage(path: string): boolean {
  const clean = path.replace(/\/_payload\.json.*$/, '').replace(/\?.*$/, '') || '/'
  const first = clean.split('/')[1] ?? ''
  const isLocalized = (LOCALES as readonly string[]).includes(first) && first !== DEFAULT_LOCALE

  return isLocalized && !prerenderSet.has(clean)
}

export default defineNuxtConfig({
  app: {
    head: {
      link: [{ href: '/favicon.svg', rel: 'icon', type: 'image/svg+xml' }],
      meta: [
        { charset: 'utf-8' },
        { content: 'width=device-width, initial-scale=1, viewport-fit=cover', name: 'viewport' },
        { content: '#0d0f15', name: 'theme-color' },
      ],
    },
  },

  brickflowUi: {
    componentPrefix: 'Brick',
    iconsPath: join(currentDir, './public/icon'),
  },

  compatibilityDate: '2024-12-26',

  components: [
    {
      path: '~/components/',
      prefix: 'Lab',
    },
  ],

  css: [join(currentDir, './assets/css/main.css'), '~/ui.css', '~/assets/css/ecosystem.css'],
  devServer: { port: 3001 },
  devtools: { enabled: false },

  experimental: {
    appManifest: false,
  },

  features: {
    inlineStyles: true,
  },

  hooks: {
    'app:templates': (app) => {
      const template = app.templates.find((item) => item.filename === 'i18n.plural.mjs')
      if (template) {
        // Import the callback directly: config serialization can turn it into [native code].
        template.getContents = () =>
          `export { plural } from ${JSON.stringify(join(currentDir, '_plugin/i18n-plural.ts'))}`
      }
    },
  },

  i18n: {
    autoDetectLanguage: false,
    defaultLocale: 'en',
    disablePageLocales: true,
    disableWatcher: true,
    fallbackLocale: 'en',
    locales: LOCALES.map((code) => ({ code, iso: getLocaleIso(code), name: LOCALE_NAMES[code] })),
    meta: false,
    missingWarn: false,
    plural,
    strategy: 'prefix_except_default',
  },

  ignore: ['**/*/translate/data.json', '**/*/translate/sample.json', '**/*/translate/ai-context.json'],

  modules: [
    i18nBundleModule,
    'nuxt-i18n-micro',
    '@brickflow/ui',
    // Registered after nuxt-i18n-micro: its prerender:routes hook drops *.xml and *.txt as internal paths.
    (_options, nuxt) => {
      nuxt.hook('prerender:routes', ({ routes }) => {
        routes.add('/sitemap.xml')
        routes.add('/robots.txt')
      })
    },
  ],

  nitro: {
    prerender: {
      crawlLinks: false,
      ignore: [isMissingLocalizedPage],
      routes: prerenderRoutes,
    },
  },

  // Pages are prerendered and served as files; a page the server renders on request is cached for an hour and
  // refreshed in the background (errors are not cached). Hashed /_nuxt files are immutable already; public files
  // keep their names across builds, so browsers reuse them for a day and refresh them in the background for a week.
  routeRules: {
    '/**': { swr: 3600 },
    ...Object.fromEntries(
      ['/art/**', '/data/**', '/fonts/**', '/icon/**', '/media/**'].map((path) => [
        path,
        { headers: { 'cache-control': 'public, max-age=86400, stale-while-revalidate=604800' } },
      ]),
    ),
  },

  runtimeConfig: {
    contentIndex,
    public: {
      contentLocales: contentIndex,
      gtmId: process.env.NUXT_PUBLIC_GTM_ID ?? '',
      siteName: 'Strategy Lab',
      siteUrl,
      spinariumApiUrl: process.env.NUXT_PUBLIC_SPINARIUM_API_URL ?? 'https://api.spinarium5.com',
      spinariumUrl: process.env.NUXT_PUBLIC_SPINARIUM_URL ?? 'https://spinarium5.com',
    },
  },

  srcDir: '.',

  telemetry: false,

  typescript: {
    strict: true,
  },

  vite: {
    clearScreen: false,
    css: {
      modules: {
        localsConvention: 'camelCaseOnly',
      },
    },
    plugins: [i18nKey(), i18nTranslate()],
    worker: {
      format: 'es',
    },
  },
})
