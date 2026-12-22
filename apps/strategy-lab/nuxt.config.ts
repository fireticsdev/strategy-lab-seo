import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { i18nBundleModule } from './_plugin/i18n-bundle'
import { i18nKey } from './_plugin/i18n-key'
import { plural } from './_plugin/i18n-plural'
import { i18nTranslate } from './_plugin/i18n-translate'
import { getContentIndex, getPageSummaries } from './data/content-index'
import { LAB_PAGE_IDS, MERGED_PREDICTOR_GAMES, NOINDEX_PAGE_IDS } from './data/lab'
import { DEFAULT_LOCALE, getLocalizedPath, LOCALE_NAMES, LOCALES, SITE_NAME } from './data/site'
import { isFlagOn } from './utils/flag'

const currentDir = dirname(fileURLToPath(import.meta.url))
const siteUrl = (process.env.NUXT_PUBLIC_SITE_URL || 'http://localhost:3001').replace(/\/$/, '')
/**
 * Indexing is opened only on the site's own domain: until then pages are noindex, robots.txt blocks crawling and every
 * response carries X-Robots-Tag (server/plugins/canonical-url.ts). Read at build time: prerendered pages keep the value.
 */
const isIndexing = isFlagOn(process.env.NUXT_PUBLIC_INDEXING)

if (isIndexing && !/^https:\/\/(?!localhost|127\.0\.0\.1)[^/]+$/.test(siteUrl)) {
  throw new Error(
    `NUXT_PUBLIC_INDEXING is on, so NUXT_PUBLIC_SITE_URL must be the https origin of the site, got "${siteUrl}"`,
  )
}

/** Ownership tags for Search Console, Bing Webmaster Tools and Yandex Webmaster, when verified by a meta tag. */
const verificationMeta = [
  { content: process.env.NUXT_GOOGLE_SITE_VERIFICATION, name: 'google-site-verification' },
  { content: process.env.NUXT_BING_SITE_VERIFICATION, name: 'msvalidate.01' },
  { content: process.env.NUXT_YANDEX_VERIFICATION, name: 'yandex-verification' },
].filter((tag): tag is { content: string; name: string } => Boolean(tag.content?.trim()))

const contentIndex = Object.fromEntries(
  Object.entries(getContentIndex(join(currentDir, 'content'))).filter(([id]) => LAB_PAGE_IDS.includes(id)),
)
/** Title and description of every indexable English page, for /llms.txt (server/routes/llms.txt.ts). */
const llmsPages = Object.fromEntries(
  Object.entries(getPageSummaries(join(currentDir, 'content'), DEFAULT_LOCALE)).filter(
    ([id]) => LAB_PAGE_IDS.includes(id) && !NOINDEX_PAGE_IDS.includes(id),
  ),
)
// Every page that has English content exists in every locale. Only the locales with their own content file are
// prerendered: they are the indexable pages, in the sitemap and hreflang. The others show the English SEO text under
// a translated UI, are noindex without a canonical (composables/seo.ts) and are rendered on request (SWR below).
const prerenderRoutes = Object.entries(contentIndex)
  .filter(([, locales]) => locales.includes(DEFAULT_LOCALE))
  .flatMap(([id, locales]) => locales.map((locale) => getLocalizedPath(id, locale)))
const prerenderSet = new Set(prerenderRoutes)

/**
 * Data files prerendered next to the pages that read them: the systems study (server/routes/research) and the
 * default answers of /picker and /analysis (server/routes/tool-answers.json.ts).
 */
const DATA_FILES = [
  ...['.json', '.csv', '-roulette.svg', '-crash.svg'].map((suffix) => `/research/betting-systems${suffix}`),
  '/research/plinko-slot-odds.csv',
  '/tool-answers.json',
]

/** Old predictor landings merged into their game page, in every locale: a permanent redirect keeps any link. */
const mergedPredictorRedirects = Object.fromEntries(
  MERGED_PREDICTOR_GAMES.flatMap((game) =>
    LOCALES.map((locale) => [
      getLocalizedPath(`${game}/predictor`, locale),
      { redirect: { statusCode: 301, to: getLocalizedPath(game, locale) } },
    ]),
  ),
)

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
      link: [
        { href: '/favicon.ico', rel: 'icon', sizes: '48x48' },
        { href: '/probaframe-mark.png', rel: 'icon', sizes: '192x192', type: 'image/png' },
        { href: '/apple-touch-icon.png', rel: 'apple-touch-icon' },
        { href: '/site.webmanifest', rel: 'manifest' },
      ],
      meta: [
        { charset: 'utf-8' },
        { content: 'width=device-width, initial-scale=1, viewport-fit=cover', name: 'viewport' },
        { content: '#0d0f15', name: 'theme-color' },
        ...verificationMeta,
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
    locales: LOCALES.map((code) => ({ code, iso: code, name: LOCALE_NAMES[code] })),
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
    // Registered after nuxt-i18n-micro: its prerender:routes hook drops *.xml, *.txt, *.json and *.svg as internal
    // paths. The data files are static on the deployed site, so their runs happen once, at build.
    (_options, nuxt) => {
      nuxt.hook('prerender:routes', ({ routes }) => {
        for (const route of ['/sitemap.xml', '/robots.txt', '/llms.txt', ...DATA_FILES]) {
          routes.add(route)
        }
      })
    },
  ],

  nitro: {
    // The SWR cache of the prerenderer (and of `nuxt dev`) lives in memory. On disk (node_modules/.cache) it outlived
    // the build, so a new build could write pages rendered by the previous one for up to an hour.
    devStorage: {
      cache: { driver: 'memory' },
    },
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
    '/**': {
      // No CSP: the first frame is inline styles and scripts (server/plugins/deferred-assets.ts).
      headers: {
        'referrer-policy': 'strict-origin-when-cross-origin',
        'strict-transport-security': 'max-age=31536000',
        'x-content-type-options': 'nosniff',
      },
      swr: 3600,
    },
    // Cloudflare keeps files without a cache header for hours: a changed robots.txt or sitemap must show within minutes.
    ...Object.fromEntries(
      ['/llms.txt', '/robots.txt', '/sitemap.xml'].map((path) => [
        path,
        { headers: { 'cache-control': 'public, max-age=300' } },
      ]),
    ),
    // The visitor's own country (server/api/country.get.ts): a cached answer would give everyone the first one.
    '/api/country': { cache: false, headers: { 'cache-control': 'private, no-store' } },
    ...mergedPredictorRedirects,
    ...Object.fromEntries(
      ['/art/**', '/data/**', '/fonts/**', '/icon/**', '/media/**'].map((path) => [
        path,
        { headers: { 'cache-control': 'public, max-age=86400, stale-while-revalidate=604800' } },
      ]),
    ),
  },

  runtimeConfig: {
    contentIndex,
    /** IndexNow key: served at /<key>.txt (server/plugins/canonical-url.ts), used by scripts/indexnow.mjs. */
    indexNowKey: process.env.NUXT_INDEX_NOW_KEY ?? '',
    llmsPages,
    public: {
      contentLocales: contentIndex,
      /** GA4 measurement ID (G-…), used only when there is no GTM container: with one, GA4 is a tag inside it. */
      ga4Id: process.env.NUXT_PUBLIC_GA4_ID ?? '',
      gtmId: process.env.NUXT_PUBLIC_GTM_ID ?? '',
      indexing: isIndexing,
      siteName: SITE_NAME,
      siteUrl,
      spinariumUrl: process.env.NUXT_PUBLIC_SPINARIUM_URL || 'https://spinarium5.com',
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
